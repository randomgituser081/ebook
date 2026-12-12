// Shared look for every email the bookstore sends (Lenhub renders the HTML as-is).

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function siteUrl(): string {
  return (process.env.SITE_URL || "https://bookstore.maekandex.com").replace(/\/+$/, "");
}

export function button(href: string, label: string): string {
  return `<p style="margin:28px 0"><a href="${href}" style="background:#5b2a4a;color:#ffffff;text-decoration:none;padding:14px 26px;border-radius:999px;font-weight:bold;display:inline-block">${escapeHtml(label)}</a></p>`;
}

export function para(html: string, muted = false): string {
  return `<p style="font-size:${muted ? 14 : 16}px;line-height:1.6;color:${muted ? "#555" : "#1a1a1a"};margin:0 0 14px">${html}</p>`;
}

/** Wraps body HTML in the Maekandex Bookstore frame. */
export function emailLayout(body: string): string {
  return `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a">
  <div style="border-bottom:3px solid #e8a33d;padding-bottom:12px;margin-bottom:22px">
    <span style="font-size:12px;letter-spacing:3px;font-weight:bold;color:#a14f5b">MAEKANDEX BOOKSTORE</span>
  </div>
  ${body}
  <p style="font-size:12px;color:#999;margin-top:36px;border-top:1px solid #eee;padding-top:14px">
    Maekandex Communications Limited · <a href="${siteUrl()}" style="color:#a14f5b">${siteUrl().replace(/^https?:\/\//, "")}</a>
  </p>
</div>`;
}
