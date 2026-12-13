// Runs inside the official image on the first initialization of the volume.
db.getSiblingDB("chess_portal").createUser({
  user: "portal",
  pwd: process.env.MONGO_APP_PASSWORD,
  roles: [{ role: "readWrite", db: "chess_portal" }],
});
