from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import HTMLResponse, RedirectResponse

from app.auth.dhanhq_oauth import DhanHQAuthError, DhanHQOAuth
from app.config import get_settings

router = APIRouter(prefix="/api/auth/dhan", tags=["DhanHQ Auth"])

oauth = DhanHQOAuth()


@router.get("/status")
async def auth_status() -> dict:
    """Check whether a valid access token is stored (from API key OAuth)."""
    return oauth.store.status()


@router.get("/login")
async def start_login() -> RedirectResponse:
    """
    Start DhanHQ OAuth (API key + secret).

    Redirects the browser to Dhan login. After success, Dhan redirects to
    DHANHQ_REDIRECT_URL with tokenId — handled by /callback.
    """
    settings = get_settings()
    if not settings.dhanhq_credentials_configured:
        raise HTTPException(
            status_code=400,
            detail=(
                "Configure DHANHQ_APP_ID, DHANHQ_APP_SECRET, DHANHQ_CLIENT_ID, "
                "and DHANHQ_REDIRECT_URL in .env. Redirect URL must match the "
                "value registered in Dhan web (My Profile → Access DhanHQ APIs)."
            ),
        )

    try:
        consent_app_id = await oauth.generate_consent()
        return RedirectResponse(url=oauth.login_url(consent_app_id), status_code=302)
    except DhanHQAuthError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.get("/login-url")
async def login_url_json() -> dict:
    """Return consent login URL as JSON (for tools that cannot follow redirects)."""
    settings = get_settings()
    if not settings.dhanhq_credentials_configured:
        raise HTTPException(
            status_code=400,
            detail="Configure DHANHQ_APP_ID, DHANHQ_APP_SECRET, DHANHQ_CLIENT_ID",
        )

    try:
        consent_app_id = await oauth.generate_consent()
        return {
            "login_url": oauth.login_url(consent_app_id),
            "redirect_url": settings.dhanhq_redirect_url,
            "instructions": (
                "Open login_url in a browser, complete Dhan login, then you will "
                "be redirected to redirect_url with tokenId."
            ),
        }
    except DhanHQAuthError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.get("/callback")
async def oauth_callback(tokenId: str = Query(..., description="From Dhan redirect")) -> HTMLResponse:
    """OAuth callback — exchange tokenId for access token and store locally."""
    settings = get_settings()
    try:
        token = await oauth.consume_consent(tokenId)
    except DhanHQAuthError as exc:
        err = str(exc)
        html = f"""
        <!DOCTYPE html>
        <html>
          <head><title>DhanHQ — Login failed</title></head>
          <body style="font-family: system-ui; max-width: 40rem; margin: 3rem auto; line-height: 1.5;">
            <h1>Dhan login failed</h1>
            <p style="color:#b91c1c;">{err}</p>
            <h2>Checklist</h2>
            <ol>
              <li>In <code>live-oi-app/backend/.env</code>, verify
                <code>DHANHQ_APP_ID</code>, <code>DHANHQ_APP_SECRET</code>,
                <code>DHANHQ_CLIENT_ID</code> match web.dhan.co → Access DhanHQ APIs → API key.</li>
              <li>Redirect URL in Dhan portal must be exactly:
                <code>{settings.dhanhq_redirect_url}</code></li>
              <li>Start login from a fresh session:
                <a href="/api/auth/dhan/login">/api/auth/dhan/login</a>
                (tokenId is one-time; refresh/reuse fails).</li>
              <li>Restart Live OI after changing <code>.env</code>.</li>
            </ol>
            <p><a href="/api/auth/dhan/status">Auth status (JSON)</a></p>
          </body>
        </html>
        """
        return HTMLResponse(content=html, status_code=502)

    html = f"""
    <!DOCTYPE html>
    <html>
      <head><title>DhanHQ — Connected</title></head>
      <body style="font-family: system-ui; max-width: 32rem; margin: 3rem auto;">
        <h1>Connected to DhanHQ</h1>
        <p>Access token saved. Valid until <strong>{token.expiry_time}</strong>.</p>
        <p>Client: <code>{token.dhan_client_id}</code>
           {f"({token.dhan_client_name})" if token.dhan_client_name else ""}</p>
        <p>You can close this tab and use the chart API.</p>
        <p><a href="/api/auth/dhan/status">Check auth status (JSON)</a></p>
      </body>
    </html>
    """
    return HTMLResponse(content=html)


@router.post("/logout")
async def logout() -> dict:
    """Clear stored access token (forces re-login)."""
    oauth.store.clear()
    return {"ok": True, "message": "Token cleared. Visit /api/auth/dhan/login to sign in again."}
