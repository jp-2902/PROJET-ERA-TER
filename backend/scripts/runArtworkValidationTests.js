require("dotenv").config();

const mongoose =
  require("mongoose");

const jwt =
  require("jsonwebtoken");

const {
  spawnSync,
} =
  require("node:child_process");

const path =
  require("node:path");

const User =
  require("../models/User");

const Artwork =
  require("../models/Artwork");

// ============================================================
// DATABASE
// ============================================================

const MONGODB_URI =
  process.env.MONGODB_URI ||
  process.env.MONGO_URI ||
  "mongodb://127.0.0.1:27017/messina_gallery";

// ============================================================
// MAIN
// ============================================================

async function main() {
  try {
    if (
      !process.env.JWT_SECRET
    ) {
      throw new Error(
        "JWT_SECRET is missing from .env"
      );
    }

    await mongoose.connect(
      MONGODB_URI
    );

    console.log(
      "✅ MongoDB connected"
    );

    // --------------------------------------------------------
    // Find an artwork and its owner dynamically.
    // --------------------------------------------------------

    const artwork =
      await Artwork.findOne({
        artist: {
          $exists: true,
          $ne: null,
        },
      }).lean();

    if (!artwork) {
      throw new Error(
        "No artwork found for validation tests."
      );
    }

    const ownerArtist =
      await User.findOne({
        _id:
          artwork.artist,

        role:
          "artist",
      }).lean();

    if (!ownerArtist) {
      throw new Error(
        "The owner artist of the selected artwork was not found."
      );
    }

    // --------------------------------------------------------
    // Temporary test JWT.
    // --------------------------------------------------------

    const ownerArtistToken =
      jwt.sign(
        {
          id:
            ownerArtist._id,

          role:
            ownerArtist.role,
        },

        process.env
          .JWT_SECRET,

        {
          expiresIn:
            "10m",
        }
      );

    console.log(
      "✅ Validation test context prepared."
    );

    console.log(
      "▶ Running artwork validation tests..."
    );

    // --------------------------------------------------------
    // Execute tests without printing the JWT.
    // --------------------------------------------------------

    const testFile =
      path.join(
        __dirname,
        "..",
        "tests",
        "integration",
        "artworkValidation.integration.test.js"
      );

    const result =
      spawnSync(
        process.execPath,
        [
          "--test",
          testFile,
        ],
        {
          stdio:
            "inherit",

          env: {
            ...process.env,

            TEST_VALIDATION_OWNER_TOKEN:
              ownerArtistToken,

            TEST_VALIDATION_ARTWORK_ID:
              artwork._id.toString(),
          },
        }
      );

    if (
      result.error
    ) {
      throw result.error;
    }

    if (
      result.status !== 0
    ) {
      process.exitCode =
        result.status || 1;
    }
  } catch (error) {
    console.error(
      "❌ VALIDATION TEST RUNNER ERROR:",
      error.message
    );

    process.exitCode = 1;
  } finally {
    await mongoose
      .disconnect()
      .catch(
        () => {}
      );

    console.log(
      "✅ MongoDB disconnected"
    );
  }
}

main();
