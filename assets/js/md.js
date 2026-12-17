/* Tiny Markdown renderer (no dependencies, works offline).
 * Supports: headings, paragraphs, lists (- / * / 1.), tables, fenced code, blockquotes, hr,
 * **bold**, *italic*, `code`, [text](url), bare URLs, and [[v:key]] video links
 * (key = a YouTube ID from library.js, or a name from videos.js).
 */
(function () {
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function ytSearch(q) { return "https://www.youtube.com/results?search_query=" + encodeURIComponent(q); }

  function dur(sec) {
    sec = +sec || 0;
    if (!sec) return "";
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return h ? h + " h " + (m ? m + " min" : "") : Math.max(1, m) + " min";
  }

  function videoLink(key) {
    const L = window.PLAN && PLAN.lib && PLAN.lib[key];
    if (L) {
      return '<span class="vid"><a href="https://www.youtube.com/watch?v=' + esc(key) + '" data-play="' + esc(key) + '" target="_blank" rel="noopener">▶ ' + esc(L[0]) + "</a>" +
        ' <span class="vid-ch">' + esc(L[1]) + (L[2] ? " · " + dur(L[2]) : "") + "</span></span>";
    }
    const v = (window.PLAN && PLAN.videos && PLAN.videos[key]) || null;
    if (!v) return '<span class="vid missing">[missing video: ' + esc(key) + "]</span>";
    const main = v.u || ytSearch(v.q || v.t);
    return '<span class="vid"><a href="' + esc(main) + '" target="_blank" rel="noopener">▶ ' + esc(v.t) + "</a>" +
      ' <span class="vid-ch">' + esc(v.c) + "</span>" +
      ' <a class="vid-search" title="Search YouTube" href="' + esc(ytSearch(v.q || v.t)) + '" target="_blank" rel="noopener">🔎</a></span>';
  }

  function inline(s) {
    // protect inline code first
    const codes = [];
    s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return "\u0000" + (codes.length - 1) + "\u0000"; });
    const vids = [];
    s = s.replace(/\[\[v:([a-zA-Z0-9_-]+)\]\]/g, (_, k) => { vids.push(k); return "\u0001" + (vids.length - 1) + "\u0001"; });
    const links = [];
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => { links.push([t, u]); return "\u0002" + (links.length - 1) + "\u0002"; });
    s = esc(s);
    s = s.replace(/(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, (u) => '<a href="' + u + '" target="_blank" rel="noopener">' + u + "</a>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
    s = s.replace(/\u0002(\d+)\u0002/g, (_, i) => {
      const [t, u] = links[+i];
      const ext = /^https?:/.test(u);
      return '<a href="' + esc(u) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + inlineNoLinks(t) + "</a>";
    });
    s = s.replace(/\u0001(\d+)\u0001/g, (_, i) => videoLink(vids[+i]));
    s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => "<code>" + esc(codes[+i]) + "</code>");
    return s;
  }
  function inlineNoLinks(t) {
    return esc(t).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }

  function render(src) {
    const lines = String(src || "").replace(/\r\n/g, "\n").split("\n");
    let out = [];
    let i = 0;
    while (i < lines.length) {
      let line = lines[i];
      if (/^\s*$/.test(line)) { i++; continue; }

      // fenced code
      let m = line.match(/^```(\w*)\s*$/);
      if (m) {
        const lang = m[1];
        const buf = [];
        i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        out.push('<div class="codewrap"><button class="copy-btn" data-copy>Copy</button><pre><code class="lang-' + esc(lang) + '">' + esc(buf.join("\n")) + "</code></pre></div>");
        continue;
      }
      // heading
      m = line.match(/^(#{1,4})\s+(.*)$/);
      if (m) {
        const lvl = m[1].length;
        const id = m[2].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        out.push("<h" + lvl + ' id="' + id + '">' + inline(m[2]) + "</h" + lvl + ">");
        i++; continue;
      }
      // hr
      if (/^---+\s*$/.test(line)) { out.push("<hr>"); i++; continue; }
      // table
      if (/^\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        const cells = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        const head = cells(line);
        i += 2;
        const rows = [];
        while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) { rows.push(cells(lines[i])); i++; }
        const emptyHead = head.every((h) => h === "");
        // 3+ columns: on phones each row becomes a card and each cell shows its column name (see .stack in style.css)
        const stack = !emptyHead && head.length >= 3;
        const lab = head.map((h) => inline(h).replace(/<[^>]+>/g, "").replace(/"/g, "&quot;"));
        const td = (j) => (stack && j > 0 && lab[j] ? `<td data-label="${lab[j]}">` : "<td>");
        let t = `<div class="tablewrap${stack ? " stack" : ""}"><table>`;
        if (!emptyHead) t += "<thead><tr>" + head.map((h) => "<th>" + inline(h) + "</th>").join("") + "</tr></thead>";
        t += "<tbody>" + rows.map((r) => "<tr>" + r.map((c, j) => td(j) + inline(c) + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>";
        out.push(t);
        continue;
      }
      // blockquote
      if (/^>\s?/.test(line)) {
        const buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, "")); i++; }
        out.push("<blockquote>" + render(buf.join("\n")) + "</blockquote>");
        continue;
      }
      // lists
      if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
        const ordered = /^\s*\d+\./.test(line);
        const items = [];
        while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
          let item = lines[i].replace(/^\s*([-*]|\d+\.)\s+/, "");
          i++;
          while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*]|\d+\.)\s+/.test(lines[i])) { item += " " + lines[i].trim(); i++; }
          items.push(item);
        }
        const tag = ordered ? "ol" : "ul";
        out.push("<" + tag + ">" + items.map((it) => "<li>" + inline(it) + "</li>").join("") + "</" + tag + ">");
        continue;
      }
      // paragraph
      const buf = [line];
      i++;
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#{1,4}\s|```|\||>|\s*([-*]|\d+\.)\s+|---+\s*$)/.test(lines[i])) { buf.push(lines[i]); i++; }
      out.push("<p>" + inline(buf.join(" ")) + "</p>");
    }
    return out.join("\n");
  }

  window.MD = { render, inline, esc, videoLink, ytSearch, dur };
})();
