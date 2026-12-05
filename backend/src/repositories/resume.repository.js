const { prisma } = require("../config/db");

async function createResume({ userId, title, originalFilename, storagePath }) {
  return prisma.resume.create({
    data: {
      user_id: userId,
      title,
      original_filename: originalFilename,
      storage_path: storagePath,
    },
  });
}

module.exports = { createResume };
