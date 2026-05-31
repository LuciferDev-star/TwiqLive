from __future__ import annotations

import asyncio
import logging
import time
from typing import Any, Optional
from urllib.parse import urlencode

import httpx
import pyotp

from app.auth.token_store import StoredToken, TokenStore
from app.config import Settings, get_settings

logger = logging.getLogger(__name__)

# Match backend-app: otplib window 1 → current ± one 30s step
_TOTP_VALID_WINDOW = 1
# Avoid hammering Dhan TOTP when many API calls fail auth at once
_TOTP_MIN_INTERVAL_SEC = 25


class DhanHQAuthError(Exception):
    """Raised when DhanHQ OAuth or token operations fail."""


class DhanHQOAuth:
    """
    DhanHQ API key + secret OAuth flow.

    Docs: https://dhanhq.co/docs/v2/authentication/#api-key-secret
    """

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()
        self.store = TokenStore(self.settings.dhanhq_token_file)
        self._refresh_lock = asyncio.Lock()
        self._last_totp_attempt_at: float = 0.0

    def _headers(self) -> dict[str, str]:
        return {
            "app_id": self.settings.dhanhq_app_id,
            "app_secret": self.settings.dhanhq_app_secret,
            "Accept": "application/json",
        }

    @staticmethod
    def _token_from_response(
        data: dict[str, Any], *, fallback_client_id: Optional[str] = None
    ) -> StoredToken:
        if data.get("status") == "error" or data.get("errorType"):
            message = data.get("message") or data.get("errorMessage") or str(data)
            raise DhanHQAuthError(message)

        access_token = data.get("accessToken")
        if not access_token:
            raise DhanHQAuthError(f"Missing accessToken in response: {data}")

        settings = get_settings()
        return StoredToken(
            access_token=access_token,
            expiry_time=str(data.get("expiryTime", "")),
            dhan_client_id=str(
                data.get("dhanClientId")
                or fallback_client_id
                or settings.dhanhq_client_id
            ),
            dhan_client_name=str(data.get("dhanClientName", "")),
        )

    def _save_token(self, data: dict[str, Any], *, fallback_client_id: Optional[str] = None) -> StoredToken:
        token = self._token_from_response(data, fallback_client_id=fallback_client_id)
        self.store.save(token)
        logger.info("DhanHQ access token stored for client %s", token.dhan_client_id)
        return token

    def _totp_codes(self) -> list[str]:
        secret = self.settings.dhanhq_totp_secret_normalized
        try:
            totp = pyotp.TOTP(secret)
        except Exception as exc:
            raise DhanHQAuthError(f"Invalid DHANHQ_TOTP_SECRET: {exc}") from exc

        now = int(time.time())
        codes: list[str] = []
        for offset in range(-_TOTP_VALID_WINDOW, _TOTP_VALID_WINDOW + 1):
            code = totp.at(now + offset * 30)
            if code not in codes:
                codes.append(code)
        return codes

    @staticmethod
    def _seconds_to_next_totp_window() -> float:
        return max(1.0, 31.0 - (time.time() % 30))

    async def _verify_token_live(self, token: StoredToken) -> bool:
        headers = {
            "access-token": token.access_token,
            "dhanClientId": token.dhan_client_id,
            "client-id": token.dhan_client_id,
            "Accept": "application/json",
        }
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.get(
                    f"{self.settings.dhanhq_base_url}/profile",
                    headers=headers,
                )
            return response.status_code < 400
        except httpx.HTTPError:
            return False

    async def generate_consent(self) -> str:
        """Step 1: create consentAppId for browser login."""
        if not self.settings.dhanhq_credentials_configured:
            raise DhanHQAuthError(
                "Set DHANHQ_APP_ID, DHANHQ_APP_SECRET, and DHANHQ_CLIENT_ID in .env"
            )

        url = (
            f"{self.settings.dhanhq_auth_url}/app/generate-consent"
            f"?{urlencode({'client_id': self.settings.dhanhq_client_id})}"
        )

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(url, headers=self._headers())

        if response.status_code >= 400:
            raise DhanHQAuthError(
                f"generate-consent failed ({response.status_code}): {response.text[:300]}"
            )

        data = response.json()
        consent_app_id = data.get("consentAppId")
        if not consent_app_id:
            raise DhanHQAuthError(f"Missing consentAppId in response: {data}")

        return consent_app_id

    def login_url(self, consent_app_id: str) -> str:
        """Step 2: URL to open in browser for Dhan login."""
        return (
            f"{self.settings.dhanhq_auth_url}/login/consentApp-login"
            f"?{urlencode({'consentAppId': consent_app_id})}"
        )

    async def consume_consent(self, token_id: str) -> StoredToken:
        """Step 3: exchange tokenId for access token (~24h)."""
        url = (
            f"{self.settings.dhanhq_auth_url}/app/consumeApp-consent"
            f"?{urlencode({'tokenId': token_id})}"
        )

        async with httpx.AsyncClient(timeout=30.0) as client:
            # Dhan docs + backend-app use GET (not POST) for this endpoint.
            response = await client.get(url, headers=self._headers())

        if response.status_code >= 400:
            detail = response.text.strip() or "(empty response body)"
            logger.error(
                "consumeApp-consent failed status=%s body=%s",
                response.status_code,
                detail[:500],
            )
            raise DhanHQAuthError(
                f"consumeApp-consent failed ({response.status_code}): {detail[:300]}"
            )

        return self._save_token(response.json())

    async def generate_access_token_with_totp(self) -> StoredToken:
        """
        Auto-login flow for servers:
        POST /app/generateAccessToken?dhanClientId=...&pin=...&totp=...
        """
        if not self.settings.dhanhq_auto_totp_configured:
            raise DhanHQAuthError(
                "Set DHANHQ_CLIENT_ID, DHANHQ_PIN, and DHANHQ_TOTP_SECRET for auto login"
            )

        now = time.time()
        if now - self._last_totp_attempt_at < _TOTP_MIN_INTERVAL_SEC:
            raise DhanHQAuthError(
                "TOTP login throttled — wait a few seconds and retry"
            )
        self._last_totp_attempt_at = now

        last_error: Optional[DhanHQAuthError] = None
        for totp_code in self._totp_codes():
            url = (
                f"{self.settings.dhanhq_auth_url}/app/generateAccessToken"
                f"?{urlencode({'dhanClientId': self.settings.dhanhq_client_id, 'pin': self.settings.dhanhq_pin, 'totp': totp_code})}"
            )

            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(url)

            try:
                data = response.json()
            except ValueError:
                data = {}

            if response.status_code < 400:
                try:
                    return self._save_token(
                        data,
                        fallback_client_id=self.settings.dhanhq_client_id,
                    )
                except DhanHQAuthError as exc:
                    last_error = exc
                    continue

            detail = response.text.strip() or str(data) or "(empty response body)"
            last_error = DhanHQAuthError(
                f"generateAccessToken failed ({response.status_code}): {detail[:300]}"
            )

        raise last_error or DhanHQAuthError("generateAccessToken failed")

    async def renew_token(self) -> StoredToken:
        """Extend session via GET /RenewToken (same as backend-app)."""
        token = self.store.load_any()
        if not token:
            raise DhanHQAuthError("No token to renew. Visit /api/auth/dhan/login")

        headers = {
            "access-token": token.access_token,
            "dhanClientId": token.dhan_client_id,
            "client-id": token.dhan_client_id,
            "Accept": "application/json",
        }
        url = f"{self.settings.dhanhq_base_url.rstrip('/')}/RenewToken"

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url, headers=headers)

        if response.status_code >= 400:
            detail = response.text.strip() or "(empty response body)"
            raise DhanHQAuthError(
                f"RenewToken failed ({response.status_code}): {detail[:300]}"
            )

        try:
            return self._save_token(response.json(), fallback_client_id=token.dhan_client_id)
        except DhanHQAuthError:
            self.store.clear()
            raise

    async def refresh_access_token(self, *, force: bool = False) -> StoredToken:
        """
        Refresh Dhan access token without browser login.
        Cached + live profile check → RenewToken → TOTP (±1 window).
        """
        async with self._refresh_lock:
            return await self._refresh_access_token_locked(force=force)

    async def _refresh_access_token_locked(self, *, force: bool = False) -> StoredToken:
        token = self.store.load()

        if not force and token:
            if await self._verify_token_live(token):
                return token
            logger.info("Stored Dhan token failed live profile check — refreshing")
            self.store.clear()
            token = None

        stored = self.store.load_any()
        if stored:
            try:
                return await self.renew_token()
            except DhanHQAuthError as exc:
                logger.warning("RenewToken failed: %s", exc)
                self.store.clear()

        if self.settings.dhanhq_auto_totp_configured:
            try:
                return await self.generate_access_token_with_totp()
            except DhanHQAuthError as exc:
                logger.warning("TOTP token generate failed: %s", exc)
                self.store.clear()

        raise DhanHQAuthError(
            "Dhan session invalid. Restart Live OI (auto TOTP) or open "
            "http://localhost:8000/api/auth/dhan/login"
        )

    async def ensure_authenticated(self) -> Optional[StoredToken]:
        """
        Startup auth: reuse valid token, else renew/TOTP (retry once after next TOTP window).
        """
        if not self.settings.dhanhq_auto_totp_configured and not self.store.load_any():
            return None

        last_error: Optional[DhanHQAuthError] = None
        for attempt in range(2):
            try:
                return await self.refresh_access_token(force=attempt > 0)
            except DhanHQAuthError as exc:
                last_error = exc
                if attempt == 0:
                    message = str(exc).lower()
                    if "invalid totp" in message or "throttled" in message:
                        wait = self._seconds_to_next_totp_window()
                        logger.info(
                            "TOTP not ready at startup — waiting %.0fs for next window",
                            wait,
                        )
                        await asyncio.sleep(wait)
                    continue
                raise

        if last_error:
            raise last_error
        return None

    def get_stored_token(self) -> Optional[StoredToken]:
        return self.store.load()

    def auth_headers(self) -> dict[str, str]:
        """Headers for DhanHQ REST/WebSocket calls."""
        token = self.store.load()
        if not token:
            raise DhanHQAuthError(
                "Not authenticated. Open http://localhost:8000/api/auth/dhan/login "
                "to complete API key login."
            )
        return {
            "access-token": token.access_token,
            # Dhan endpoints are inconsistent across products; send both forms.
            "dhanClientId": token.dhan_client_id,
            "client-id": token.dhan_client_id,
            "Accept": "application/json",
        }

    async def profile(self) -> dict[str, Any]:
        """Verify token via GET /profile."""
        headers = self.auth_headers()
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(
                f"{self.settings.dhanhq_base_url}/profile",
                headers=headers,
            )
        if response.status_code >= 400:
            raise DhanHQAuthError(
                f"profile check failed ({response.status_code}): {response.text[:300]}"
            )
        return response.json()
