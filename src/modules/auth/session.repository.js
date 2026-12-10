import Session from "../../models/session.model.js";
import RefreshToken from "../../models/refreshToken.model.js";

async function createSession(data, dbSession) {
  const session = new Session(data);

  return dbSession ? session.save({ session: dbSession }) : session.save();
}

async function createRefreshToken(data, dbSession) {
  const refreshToken = new RefreshToken(data);

  return dbSession
    ? refreshToken.save({ session: dbSession })
    : refreshToken.save();
}

async function findRefreshTokenWithHash(tokenHash, opts = {}) {
  return RefreshToken.findOne({ tokenHash }, null, opts);
}

async function findUserActiveSession(userId, opts = {}) {
  return await Session.findOne({ userId, status: "active" }, null, opts);
}

async function findSessionById(id, opts = {}) {
  return await Session.findById(id, null, opts);
}

async function revokeSession(sessionId, reason, now, opts = {}) {
  await Session.findByIdAndUpdate(
    sessionId,
    {
      $set: {
        status: "revoked",
        revokedAt: now,
        revokedReason: reason,
      },
    },
    opts,
  );

  await RefreshToken.findOneAndUpdate(
    { sessionId, status: "active" },
    { $set: { status: "revoked" } },
    opts,
  );
}

async function updateSessionById(id, data = {}, opts = {}) {
  return await Session.findByIdAndUpdate(id, data, opts);
}

async function updateSession(where = {}, data = {}, opts = {}) {
  return await Session.updateOne(where, data, opts);
}

async function updateRefreshToken(where = {}, data = {}, opts = {}) {
  return await RefreshToken.updateOne(where, data, opts);
}

export default {
  createSession,
  createRefreshToken,
  findRefreshTokenWithHash,
  findUserActiveSession,
  findSessionById,
  revokeSession,
  updateSession,
  updateSessionById,
  updateRefreshToken,
};
