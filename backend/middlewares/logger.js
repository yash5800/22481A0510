const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

let LOGGING_API_TOKEN = ''; // Token will be set dynamically

// Get Token
(async () => {
  try {
    const auth = {
      email: "yaswanthjk580@gmail.com",
      name: "Alaparthi Yaswanth Kiran",
      rollNo: "22481A0510",
      accessCode: "HbDppG",
      clientID: "2953b84d-b2d2-4de0-aa32-a478ecc334c5",
      clientSecret: "EbfVDmGbGQsgmfKG"
    };

    const response = await fetch('http://20.244.56.144/evaluation-service/auth', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(auth)
    });

    const data = await response.json();
    if (response.ok) {
      LOGGING_API_TOKEN = data.access_token;
      console.log("✅ Token received");
    } else {
      console.error("❌ Auth failed:", data);
    }
  } catch (error) {
    console.error("❌ Error fetching token:", error.message);
  }
})();

async function Log(stack, level, pkg, message) {
  const VALID_STACKS = ['backend', 'frontend'];
  const VALID_LEVELS = ['debug', 'info', 'warn', 'error', 'fatal'];
  const VALID_PACKAGES = [
    "cache", "controller", "cron_job", "db", "domain", "handler", "repos",
    "auth", "config", "middleware", "utils"
  ];

  if (!VALID_STACKS.includes(stack) || !VALID_LEVELS.includes(level) || !VALID_PACKAGES.includes(pkg)) {
    console.error("❌ Invalid log parameters:", { stack, level, pkg });
    return;
  }

  if (!LOGGING_API_TOKEN) {
    console.error("❌ Logging token not yet set.");
    return;
  }

  try {
    const response = await fetch('http://20.244.56.144/evaluation-service/logs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${LOGGING_API_TOKEN}`
      },
      body: JSON.stringify({ stack, level, package: pkg, message })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("❌ Logging failed:", data);
    } else {
      console.log("✅ Log sent:", data);
    }
  } catch (error) {
    console.error("❌ Error sending log:", error.message);
  }
}

const loggerMiddleware = async (req, res, next) => {
  const timestamp = new Date().toISOString();
  const message = `[${timestamp}] ${req.method} ${req.originalUrl}`;
  console.log(message);

  await Log("backend", "info", "middleware", message);

  next();
};

module.exports = loggerMiddleware;
module.exports.Log = Log;
