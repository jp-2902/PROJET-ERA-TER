const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { spawnSync } = require("node:child_process");

require("dotenv").config();

const User = require("../models/User");
const Artwork = require("../models/Artwork");

// ============================================================
// DATABASE CONFIGURATION
// ============================================================

const mongoURI =
  process.env.MONGO_URI ||
  process.env.MONGODB_URI ||
  process.env.MONGODB_URL ||
  "mongodb://127.0.0.1:27017/messina_gallery";

// ============================================================
// JWT
// ============================================================

function createTestToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error(
      "JWT_SECRET is missing from backend/.env."
    );
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "10m",
    }
  );
}

// ============================================================
// FIND GENERIC TEST IDENTITIES
// ============================================================

async function findSecurityTestContext() {
  const artists =
    await User.find({
      role: "artist",
    }).select("_id role");

  if (artists.length < 2) {
    throw new Error(
      "At least two artist accounts are required to run artwork access security tests."
    );
  }

  let ownerArtist = null;
  let ownerArtwork = null;

  for (const artist of artists) {
    const artwork =
      await Artwork.findOne({
        artist: artist._id,
      }).select("_id artist");

    if (artwork) {
      ownerArtist = artist;
      ownerArtwork = artwork;
      break;
    }
  }

  if (
    !ownerArtist ||
    !ownerArtwork
  ) {
    throw new Error(
      "No artwork belonging to an artist was found."
    );
  }

  const otherArtist =
    artists.find(
      (artist) =>
        artist._id.toString() !==
        ownerArtist._id.toString()
    );

  if (!otherArtist) {
    throw new Error(
      "Another artist account is required."
    );
  }

  const regularUser =
    await User.findOne({
      role: "user",
    }).select("_id role");

  if (!regularUser) {
    throw new Error(
      'At least one account with role "user" is required.'
    );
  }

  return {
    ownerArtist,
    otherArtist,
    regularUser,
    ownerArtwork,
  };
}

// ============================================================
// RUN
// ============================================================

async function main() {
  try {
    console.log(
      "Connecting to MongoDB..."
    );

    await mongoose.connect(
      mongoURI
    );

    console.log(
      "✅ MongoDB connected"
    );

    const {
      ownerArtist,
      otherArtist,
      regularUser,
      ownerArtwork,
    } =
      await findSecurityTestContext();

    console.log("");
    console.log(
      "Security test context:"
    );

    console.log(
      "✅ Owner artist found"
    );

    console.log(
      "✅ Another artist found"
    );

    console.log(
      "✅ Regular user found"
    );

    console.log(
      "✅ Owner artwork found"
    );

    console.log("");
    console.log(
      "No account identity, password or JWT is displayed."
    );
    console.log("");

    const testEnvironment = {
      ...process.env,

      TEST_OWNER_ARTIST_TOKEN:
        createTestToken(
          ownerArtist
        ),

      TEST_OTHER_ARTIST_TOKEN:
        createTestToken(
          otherArtist
        ),

      TEST_REGULAR_USER_TOKEN:
        createTestToken(
          regularUser
        ),

      TEST_OWNER_ARTWORK_ID:
        ownerArtwork._id.toString(),
    };

    await mongoose.disconnect();

    console.log(
      "Running artwork access security tests..."
    );

    console.log("");

    const result =
      spawnSync(
        process.execPath,
        [
          "--test",
          "tests/integration/artworkAccessSecurity.integration.test.js",
        ],
        {
          cwd:
            process.cwd(),

          env:
            testEnvironment,

          stdio:
            "inherit",
        }
      );

    if (
      result.error
    ) {
      throw result.error;
    }

    process.exitCode =
      result.status ?? 1;
  } catch (error) {
    try {
      if (
        mongoose.connection
          .readyState !== 0
      ) {
        await mongoose.disconnect();
      }
    } catch {
      // Ignore disconnect error.
    }

    console.error("");
    console.error(
      "❌ Unable to run artwork access security tests."
    );

    console.error(
      error.message
    );

    process.exitCode = 1;
  }
}

main();
