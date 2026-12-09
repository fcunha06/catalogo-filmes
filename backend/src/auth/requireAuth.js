const NAO_AUTENTICADO = { erro: 'Não autenticado' };

function requireAuth(verifyToken) {
  return async (req, res, next) => {
    // Esquema é case-insensitive (RFC 6750); token vazio é rejeitado.
    const match = /^Bearer (\S+)$/i.exec(req.headers.authorization || '');
    if (!match) return res.status(401).json(NAO_AUTENTICADO);
    const accessToken = match[1];
    let user = null;
    try {
      user = await verifyToken(accessToken);
    } catch {
      user = null;
    }
    if (!user || !user.id) return res.status(401).json(NAO_AUTENTICADO);
    req.user = { id: user.id, accessToken };
    next();
  };
}

module.exports = { requireAuth };
