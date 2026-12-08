const test =
  require("node:test");

const assert =
  require("node:assert/strict");

// ============================================================
// CONFIGURATION
// ============================================================

const BASE_URL =
  process.env.TEST_API_URL ||
  "http://localhost:5001";

// ============================================================
// HELPER
// ============================================================

async function request(
  path,
  {
    method = "GET",
    body,
    token = "",
  } = {}
) {
  const headers = {};

  if (body !== undefined) {
    headers["Content-Type"] =
      "application/json";
  }

  if (token) {
    headers.Authorization =
      `Bearer ${token}`;
  }

  const response =
    await fetch(
      `${BASE_URL}${path}`,
      {
        method,
        headers,

        body:
          body !== undefined
            ? JSON.stringify(
                body
              )
            : undefined,
      }
    );

  let responseBody =
    null;

  try {
    responseBody =
      await response.json();
  } catch {
    responseBody =
      null;
  }

  return {
    response,
    body:
      responseBody,
  };
}

// ============================================================
// TEST 1
// HEALTH
// ============================================================

test(
  "Core routes: backend health must be available",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        "/api/health"
      );

    assert.equal(
      response.status,
      200
    );

    assert.equal(
      body?.status,
      "online"
    );
  }
);

// ============================================================
// TEST 2
// LOGIN WITHOUT REQUIRED DATA
// ============================================================

test(
  "Core routes: login without credentials must be rejected",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        "/api/auth/login",
        {
          method:
            "POST",

          body: {},
        }
      );

    assert.equal(
      response.status,
      400
    );

    assert.equal(
      body?.success,
      false
    );

    assert.match(
      String(
        body?.message ||
          ""
      ),
      /email.*password.*required/i
    );
  }
);

// ============================================================
// TEST 3
// INVALID LOGIN
// ============================================================

test(
  "Core routes: invalid login must be rejected",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        "/api/auth/login",
        {
          method:
            "POST",

          body: {
            email:
              "unknown-user@messina-gallery.test",

            password:
              "wrong-password",
          },
        }
      );

    assert.equal(
      response.status,
      401
    );

    assert.equal(
      body?.success,
      false
    );
  }
);

// ============================================================
// TEST 4
// INVALID REGISTRATION
// ============================================================

test(
  "Core routes: registration without required fields must be rejected",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        "/api/auth/register",
        {
          method:
            "POST",

          body: {},
        }
      );

    assert.equal(
      response.status,
      400
    );

    assert.equal(
      body?.success,
      false
    );

    assert.match(
      String(
        body?.message ||
          ""
      ),
      /required fields/i
    );
  }
);

// ============================================================
// TEST 5
// CREATE ARTWORK WITHOUT AUTHENTICATION
// ============================================================

test(
  "Core routes: artwork creation requires authentication",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        "/api/artworks",
        {
          method:
            "POST",

          body: {
            title:
              "Test artwork",

            description:
              "Test",

            category:
              "Painting",

            price:
              100,
          },
        }
      );

    assert.equal(
      response.status,
      401
    );

    assert.equal(
      body?.success,
      false
    );
  }
);

// ============================================================
// TEST 6
// INTERNAL CERTIFICATE WITHOUT AUTHENTICATION
// ============================================================

test(
  "Core routes: internal certificate requires authentication",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        "/api/artworks/000000000000000000000000/certificate",
        {
          method:
            "POST",
        }
      );

    assert.equal(
      response.status,
      401
    );

    assert.equal(
      body?.success,
      false
    );
  }
);

// ============================================================
// TEST 7
// NFT CERTIFICATION WITHOUT AUTHENTICATION
// ============================================================

test(
  "Core routes: NFT certification requires authentication",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        "/api/artworks/000000000000000000000000/nft-certification",
        {
          method:
            "POST",

          body: {
            artistWallet:
              "0x0000000000000000000000000000000000000001",
          },
        }
      );

    assert.equal(
      response.status,
      401
    );

    assert.equal(
      body?.success,
      false
    );
  }
);

// ============================================================
// TEST 8
// UNKNOWN ROUTE
// ============================================================

test(
  "Core routes: unknown API route must return 404",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        "/api/lot4-route-does-not-exist"
      );

    assert.equal(
      response.status,
      404
    );

    assert.equal(
      body?.success,
      false
    );
  }
);


