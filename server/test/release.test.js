const test = require("node:test");
const assert = require("node:assert/strict");
const Worker = require("../models/Worker");
const User = require("../models/User");
const Job = require("../models/JobRequest");
const workers = require("../controllers/workerController");
const jobs = require("../controllers/jobController");
const validate = require("../validators/workerValidator");
const id = "000000000000000000000001";
const user = { _id: id, role: "worker" };
function response() {
  return {
    code: 200,
    status(n) { this.code = n; return this; },
    json(body) { this.body = body; return this; },
  };
}

test("registration requires a valid GeoJSON point", () => {
  const body = { fullName: "Test", skills: [{ category: "Repair" }], experience: 1,
    hourlyRate: { min: 100, max: 200 }, serviceRadius: 5 };
  for (const coordinates of [[], [1, 91], [181, 1], ["0", 0], [1, 2]]) {
    const res = response();
    validate({ body: { ...body, location: { type: "Point", coordinates } } }, res, () => res.status(204));
    assert.equal(res.code, coordinates[1] === 2 ? 204 : 400);
  }
});

test("registration respects availability and requires admin verification", async t => {
  t.mock.method(Worker, "findOne", async () => null);
  t.mock.method(Worker, "create", async row => row);
  for (const isAvailable of [true, false]) {
    const res = response();
    await workers.registerWorker({ user: { ...user, role: "pending", save: async () => {} },
      body: { isAvailable } }, res);
    assert.equal(res.code, 201);
    assert.equal(res.body.worker.isAvailable, isAvailable);
    assert.equal(res.body.worker.verificationStatus, "pending");
  }
});

test("profile updates only accept editable fields", async t => {
  t.mock.method(Worker, "findOne", async () => ({ save: async () => {} }));
  for (const key of ["verificationStatus", "reputationScore", "user", "phone", "location"]) {
    const res = response();
    await workers.updateMyProfile({ user, body: { [key]: "changed" } }, res);
    assert.equal(res.code, 400);
  }
  const res = response();
  await workers.updateMyProfile({ user, body: { bio: "Updated" } }, res);
  assert.equal(res.body.worker.bio, "Updated");
});

test("worker detail only returns public fields for verified workers", async t => {
  const lookup = t.mock.method(Worker, "findOne", () => ({
    lean: async () => ({ _id: id, fullName: "Test", phone: "private", location: {}, user: id }),
  }));
  const res = response();
  await workers.getWorkerById({ user, params: { id } }, res);
  assert.equal(lookup.mock.calls[0].arguments[0].verificationStatus, "verified");
  assert.deepEqual(JSON.parse(JSON.stringify(res.body.worker)), { _id: id, fullName: "Test", profilePhoto: null });
});

test("search rejects invalid radii before database access", async () => {
  for (const radius of [0, -1, 101, "NaN"]) {
    const res = response();
    await workers.getNearbyWorkers({ query: { lat: 15, lng: 75, radius } }, res);
    assert.equal(res.code, 400);
  }
});

test("only customers can create bookings", async () => {
  const res = response();
  await jobs.createJob({ user, body: {} }, res);
  assert.equal(res.code, 403);
});

test("worker sees contact and address only while accepted", async t => {
  t.mock.method(Worker, "findOne", async () => user);
  const rows = ["pending", "accepted", "completed", "rejected", "cancelled"].map(status =>
    ({ status, address: "private", customer: { phone: "private" } }));
  t.mock.method(Job, "find", () => ({
    populate() { return this; }, sort() { return this; }, lean: async () => rows,
  }));
  const res = response();
  await jobs.getWorkerJobs({ user }, res);
  for (const row of res.body.jobs) {
    assert.equal(Boolean(row.address), row.status === "accepted");
    assert.equal(Boolean(row.customer.phone), row.status === "accepted");
  }
});

test("booking updates require ownership and expected previous status in the write", async t => {
  t.mock.method(Worker, "findOne", async () => user);
  const write = t.mock.method(Job, "findOneAndUpdate", async () => null);
  for (const [method, status, previous] of [
    ["acceptJob", "accepted", "pending"], ["rejectJob", "rejected", "pending"],
    ["completeJob", "completed", "accepted"], ["cancelJob", "cancelled", { $in: ["pending", "accepted"] }],
  ]) {
    const res = response();
    await jobs[method]({ user, params: { id } }, res);
    assert.equal(res.code, 404);
    const [filter, change] = write.mock.calls.at(-1).arguments;
    assert.deepEqual(filter, { _id: id, [method === "cancelJob" ? "customer" : "worker"]: id, status: previous });
    assert.equal(change.$set.status, status);
  }
});

test("inactive accounts cannot resume and database outages do not signal logout", async t => {
  const auth = require("../middleware/auth");
  process.env.JWT_ACCESS_SECRET = require("node:crypto").randomUUID();
  const token = require("../utils/generateTokens").generateAccessToken(user);
  const lookup = t.mock.method(User, "findById", () => ({ select: async () => ({ isActive: false }) }));
  const req = { headers: { authorization: "Bearer " + token } };
  const res = response();
  await auth(req, res, assert.fail);
  assert.equal(res.code, 401);
  lookup.mock.mockImplementation(() => { throw new Error("offline"); });
  await auth(req, res, assert.fail);
  assert.equal(res.code, 503);
});

test("deletion request is authenticated, account scoped and repeatable", async t => {
  const app = require("express")();
  app.use("/users", require("../routes/userRoutes"));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await require("node:events").once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port + "/users/deletion-request";
  assert.equal((await fetch(url, { method: "POST" })).status, 401);
  process.env.JWT_ACCESS_SECRET = require("node:crypto").randomUUID();
  const token = require("../utils/generateTokens").generateAccessToken(user);
  t.mock.method(User, "findById", () => ({ select: async () => ({ ...user, isActive: true }) }));
  const write = t.mock.method(User, "updateOne", async () => ({}));
  for (let i = 0; i < 2; i++) {
    const result = await fetch(url, { method: "POST", headers: { authorization: "Bearer " + token } });
    assert.equal(result.status, 202);
    assert.deepEqual(write.mock.calls[i].arguments[0], { _id: id, deletionRequestedAt: null });
  }
});

test("blocks use the stored author and never a client-supplied user ID", async t => {
  const { safetyAction } = require("../controllers/safetyController");
  t.mock.method(Worker, "findById", async () => ({ user: "author" }));
  const write = t.mock.method(User, "updateOne", async () => ({}));
  const res = response();
  await safetyAction({ user, body: { action: "block", kind: "worker", contentId: id, author: "other" } }, res);
  assert.equal(res.code, 200);
  assert.deepEqual(write.mock.calls[0].arguments, [{ _id: id }, { $addToSet: { blockedUsers: "author" } }]);
});

test("blocked customer cannot request another booking", async t => {
  t.mock.method(Worker, "findById", async () => ({ user: "worker" }));
  t.mock.method(User, "exists", async () => true);
  const res = response();
  await jobs.createJob({ user: { ...user, role: "customer" }, body: {
    workerId: id, title: "Repair", address: "Test", description: "Test", scheduledDate: "2030-01-01",
  } }, res);
  assert.equal(res.code, 403);
});
