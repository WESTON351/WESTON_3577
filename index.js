const express = require("express");
const cookieParser = require("cookie-parser");
const { createProxyMiddleware, responseInterceptor } = require("http-proxy-middleware");

const app = express();
const storedCookies = [];
const PORT = process.env.PORT || 5000;

app.use(cookieParser());

const customProxy = createProxyMiddleware({
  target: "https://arsenic.smartfoloo.space/",
  changeOrigin: true,
  ws: true,
  selfHandleResponse: true,
  on: {
    proxyReq: (proxyReq) => {
      storedCookies.forEach((cookie) => {
        proxyReq.setHeader("cookie", `${cookie.name}=${cookie.value}`);
      });
      // Prevent gzip compression so we can cleanly inject our UI cleaner
      proxyReq.removeHeader("accept-encoding");
    },
    proxyRes: responseInterceptor(async (responseBuffer, proxyRes, req, res) => {
      const contentType = proxyRes.headers["content-type"] || "";
      if (contentType.includes("text/html")) {
        let html = responseBuffer.toString("utf8");
        const isolateScript = `
          <style>
            /* Hide navigation sidebars, headers, and branding */
            nav, aside, header, footer, [class*="sidebar"], [class*="navbar"], [class*="nav-"], [class*="brand"], [class*="logo"] {
              display: none !important;
            }
            main, [class*="content"], [class*="chat"], [class*="container"] {
              margin-left: 0 !important;
              width: 100vw !important;
              max-width: 100vw !important;
            }
          </style>
          <script>
            window.addEventListener("DOMContentLoaded", () => {
              // Automatically click the AI tab/button if not already on the AI screen
              const interval = setInterval(() => {
                const links = Array.from(document.querySelectorAll("a, button"));
                const aiBtn = links.find(el => el.textContent.trim().toLowerCase() === "ai" || (el.getAttribute("href") && el.getAttribute("href").includes("ai")));
                if (aiBtn) {
                  aiBtn.click();
                  clearInterval(interval);
                }
              }, 300);
              setTimeout(() => clearInterval(interval), 5000);
            });
          </script>
        `;
        return html.replace("</head>", isolateScript + "</head>");
      }
      return responseBuffer;
    })
  }
});

app.use((req, res, next) => {
  const ignoredPaths = ["/404.html"];
  if (!ignoredPaths.includes(req.url)) {
    customProxy(req, res, next);
  } else {
    next();
  }
});

const server = app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});

server.on("upgrade", customProxy.upgrade);
