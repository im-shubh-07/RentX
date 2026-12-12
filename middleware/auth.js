const isLoggedIn = (req, res, next) => {
  if (!req.session.userId) {
    return res.redirect("/login");
  }
  next();
};

const isGuest = (req, res, next) => {
  if (!req.session.userId || req.session.role !== "guest") {
    return res.redirect("/login");
  }
  next();
};

const isHost = (req, res, next) => {
  if (!req.session.userId || req.session.role !== "host") {
    return res.redirect("/login");
  }
  next();
};

const isAdmin = (req, res, next) => {
  if (!req.session.userId) {
    return res.redirect("/login");
  }
  if (req.session.role !== "admin") {
    return res.status(403).send("Access Denied: Admins Only.");
  }
  next();
};

module.exports = { isLoggedIn, isGuest, isHost, isAdmin };