const {
  generateConsent,
  getLoginUrl,
  completeOAuthLogin,
  getSessionStatus,
  refreshAccessToken,
} = require("../services/dhanAuth");

const startAuth = async (req, res, next) => {
  try {
    const consentAppId = await generateConsent();
    const loginUrl = getLoginUrl(consentAppId);
    res.json({
      success: true,
      message: "Open loginUrl in a browser, complete Dhan login, then call callback with tokenId.",
      consentAppId,
      loginUrl,
      callbackHint: "Redirect URL in Dhan dashboard must match DHAN_REDIRECT_URL (e.g. http://YOUR_IP:5000/api/dhan/callback).",
    });
  } catch (error) {
    next(error);
  }
};

const authCallback = async (req, res, next) => {
  try {
    const tokenId = req.query.tokenId;
    if (!tokenId) {
      return res.status(400).json({
        error: "Missing tokenId. Complete login via GET /api/dhan/auth/start first.",
      });
    }

    const session = await completeOAuthLogin(tokenId);

    res.json({
      success: true,
      message: "Dhan access token saved (~24h). Auto-renew scheduled before expiry.",
      dhanClientId: session.dhanClientId,
      expiryTime: session.expiryTime,
      source: session.source,
    });
  } catch (error) {
    next(error);
  }
};

const getStatus = async (req, res, next) => {
  try {
    res.json(getSessionStatus());
  } catch (error) {
    next(error);
  }
};

const manualRefresh = async (req, res, next) => {
  try {
    const session = await refreshAccessToken();
    res.json({
      success: true,
      message: "Token refreshed",
      status: getSessionStatus(),
      expiryTime: session.expiryTime,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { startAuth, authCallback, getStatus, manualRefresh };
