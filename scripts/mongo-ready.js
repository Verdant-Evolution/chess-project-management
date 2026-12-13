const admin = db.getSiblingDB("admin");
admin.auth("root", process.env.MONGO_INITDB_ROOT_PASSWORD);
const hello = admin.runCommand({ hello: 1 });
if (hello.setName === "portal" && hello.isWritablePrimary) quit(0);
if (hello.isreplicaset) {
  admin.runCommand({
    replSetInitiate: {
      _id: "portal",
      members: [{ _id: 0, host: "mongo:27017" }],
    },
  });
}
quit(1);
