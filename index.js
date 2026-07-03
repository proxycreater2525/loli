export default {
  async fetch(request) {
    const url = new URL(request.url);
    let targetString = url.pathname.slice(1) + url.search;

    // パスが空、または http から始まらない場合はポータル画面（HTML）を表示
    if (!targetString.startsWith('http')) {
      return new Response(generatePortalHTML(request.url), {
        headers: { "Content-Type": "text/html;charset=UTF-8" },
      });
    }

    // URLが含まれている場合はプロキシとして動作
    try {
      const targetUrl = new URL(targetString);
      const newHeaders = new Headers(request.headers);
      newHeaders.set("Host", targetUrl.host);
      newHeaders.set("Referer", targetUrl.origin);

      const response = await fetch(new Request(targetUrl, {
        method: request.method,
        headers: newHeaders,
        body: request.body,
        redirect: 'manual'
      }));

      let body = await response.arrayBuffer();
      if (response.headers.get("Content-Type")?.includes("text/html")) {
        let text = new TextDecoder().decode(body);
        const proxyUrl = new URL(request.url).origin;
        text = text.replace(/href="\/(?!`)/g, `href="${proxyUrl}/`);
        text = text.replace(/href="http(s?):\/\//g, `href="${proxyUrl}/http$1://`);
        body = new TextEncoder().encode(text);
      }

      const modifiedResponse = new Response(body, response);
      modifiedResponse.headers.delete("Content-Security-Policy");
      modifiedResponse.headers.delete("X-Frame-Options");
      return modifiedResponse;

    } catch (e) {
      return new Response(`<h1>エラー</h1><p>URLが正しくありません。</p>`, { status: 400, headers: { "Content-Type": "text/html;charset=UTF-8" } });
    }
  }
};

function generatePortalHTML(proxyOrigin) {
  const origin = proxyOrigin.replace(/\/$/, "");
  return `
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cloudflare Proxy</title>
    <style>
        body { font-family: sans-serif; background-color: #fff; margin: 0; padding: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; text-align: center; }
        .container { width: 90%; max-width: 1000px; }
        #url-input { width: 100%; max-width: 900px; padding: 12px; font-size: 16px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box; margin-bottom: 15px; }
        #go-btn { width: 100%; max-width: 900px; padding: 12px; font-size: 16px; background-color: #f8f9fa; color: #333; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; }
        #go-btn:hover { background-color: #e8e9ea; }
        .icon-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 25px; margin-top: 40px; }
        .icon-item { width: 80px; text-align: center; text-decoration: none; color: #333; transition: transform 0.2s; }
        .icon-item:hover { transform: scale(1.1); }
        .icon-item img { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
        .icon-item span { display: block; margin-top: 8px; font-size: 12px; }
        .info-text { font-size: 14px; color: #666; margin-top: 20px; text-align: left; width: 100%; max-width: 900px; }
    </style>
</head>
<body>
    <div class="container">
        <input type="text" id="url-input" placeholder="https://www.google.com" value="https://www.google.com">
        <button id="go-btn">Go</button>
        <div class="info-text">切换线路: [当前站点]</div>
        <div class="icon-grid">
            <a href="${origin}/https://www.google.com" class="icon-item"><img src="https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_Homepage_Logo.svg"><span>Google</span></a>
            <a href="${origin}/https://www.youtube.com" class="icon-item"><img src="https://upload.wikimedia.org/wikipedia/commons/e/ef/Youtube_logo.png"><span>YouTube</span></a>
            <a href="${origin}/https://twitter.com" class="icon-item"><img src="https://upload.wikimedia.org/wikipedia/commons/c/ce/Twitter_Logo.png"><span>Twitter</span></a>
            <a href="${origin}/https://www.wikipedia.org" class="icon-item"><img src="https://upload.wikimedia.org/wikipedia/commons/7/7e/Wikipedia-logo.png"><span>Wikipedia</span></a>
            <a href="${origin}/https://github.com" class="icon-item"><img src="https://upload.wikimedia.org/wikipedia/commons/9/91/Octicons-mark-github.svg"><span>GitHub</span></a>
            <a href="${origin}/https://www.facebook.com" class="icon-item"><img src="https://upload.wikimedia.org/wikipedia/commons/0/05/Facebook_Logo_%282019%29.png"><span>Facebook</span></a>
        </div>
    </div>
    <script>
        document.getElementById('go-btn').addEventListener('click', function() {
            let input = document.getElementById('url-input').value.trim();
            if (input) {
                if (!input.startsWith('http')) { input = 'https://' + input; }
                window.location.href = window.location.origin + '/' + input;
            }
        });
        document.getElementById('url-input').addEventListener('keypress', function (e) {
            if (e.key === 'Enter') { document.getElementById('go-btn').click(); }
        });
    </script>
</body>
</html>
`;
}