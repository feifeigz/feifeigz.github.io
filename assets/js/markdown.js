/* Minimal, dependency-free Markdown renderer with HTML escaping */
(function (global) {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function resolveUrl(url, assetUrl) {
    if (!assetUrl) return url;
    if (/^(https?:|mailto:|data:|#|\/\/)/i.test(url)) return url;
    return assetUrl(url);
  }

  function inline(text, assetUrl) {
    var s = esc(text);
    // code spans first (protect content)
    var codes = [];
    s = s.replace(/`([^`]+)`/g, function (_, c) {
      codes.push('<code>' + c + '</code>');
      return '\u0000CODE' + (codes.length - 1) + '\u0000';
    });
    // images
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, function (_, alt, url, title) {
      return '<img src="' + esc(resolveUrl(url, assetUrl)) + '" alt="' + alt + '"' + (title ? ' title="' + title + '"' : '') + ' loading="lazy">';
    });
    // links
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, function (_, label, url, title) {
      var href = resolveUrl(url, assetUrl);
      var ext = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
      return '<a href="' + esc(href) + '"' + (title ? ' title="' + title + '"' : '') + ext + '>' + label + '</a>';
    });
    s = s.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    s = s.replace(/\u0000CODE(\d+)\u0000/g, function (_, i) { return codes[Number(i)]; });
    return s;
  }

  function render(md, assetUrl) {
    var lines = String(md || '').replace(/\r\n?/g, '\n').split('\n');
    var out = [], i = 0;
    function isTableSep(line) { return /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.includes('-'); }

    while (i < lines.length) {
      var line = lines[i];

      // fenced code block
      var fence = line.match(/^\s*```\s*([\w+-]*)\s*$/);
      if (fence) {
        var code = [], lang = fence[1];
        i++;
        while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) { code.push(lines[i]); i++; }
        i++;
        out.push('<pre><code' + (lang ? ' class="language-' + esc(lang) + '"' : '') + '>' + esc(code.join('\n')) + '</code></pre>');
        continue;
      }

      // blank line
      if (/^\s*$/.test(line)) { i++; continue; }

      // heading
      var h = line.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        var level = h[1].length;
        out.push('<h' + level + '>' + inline(h[2], assetUrl) + '</h' + level + '>');
        i++;
        continue;
      }

      // horizontal rule
      if (/^\s*(---+|\*\*\*+|___+)\s*$/.test(line)) { out.push('<hr>'); i++; continue; }

      // blockquote
      if (/^\s*>\s?/.test(line)) {
        var quote = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) { quote.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
        out.push('<blockquote>' + render(quote.join('\n'), assetUrl) + '</blockquote>');
        continue;
      }

      // table
      if (line.includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        var head = line.split('|').map(function (c) { return c.trim(); }).filter(function (c, idx, arr) { return !(idx === 0 && !c) && !(idx === arr.length - 1 && !c); });
        i += 2;
        var rows = [];
        while (i < lines.length && lines[i].includes('|') && !/^\s*$/.test(lines[i])) {
          rows.push(lines[i].split('|').map(function (c) { return c.trim(); }).filter(function (c, idx, arr) { return !(idx === 0 && !c) && !(idx === arr.length - 1 && !c); }));
          i++;
        }
        var t = '<table><thead><tr>' + head.map(function (c) { return '<th>' + inline(c, assetUrl) + '</th>'; }).join('') + '</tr></thead><tbody>';
        t += rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + inline(c, assetUrl) + '</td>'; }).join('') + '</tr>'; }).join('');
        out.push(t + '</tbody></table>');
        continue;
      }

      // list (unordered / ordered / task)
      var ul = /^\s*[-*+]\s+/.test(line), ol = /^\s*\d+\.\s+/.test(line);
      if (ul || ol) {
        var items = [], re = ul ? /^\s*[-*+]\s+/ : /^\s*\d+\.\s+/;
        while (i < lines.length && re.test(lines[i])) {
          var item = lines[i].replace(re, '');
          var task = item.match(/^\[([ xX])\]\s+(.*)$/);
          if (task) {
            items.push('<li><input type="checkbox" disabled' + (task[1].toLowerCase() === 'x' ? ' checked' : '') + '> ' + inline(task[2], assetUrl) + '</li>');
          } else {
            items.push('<li>' + inline(item, assetUrl) + '</li>');
          }
          i++;
        }
        out.push('<' + (ul ? 'ul' : 'ol') + '>' + items.join('') + '</' + (ul ? 'ul' : 'ol') + '>');
        continue;
      }

      // paragraph
      var para = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^\s*(#{1,6}\s+|>\s?|```|[-*+]\s+|\d+\.\s+|---+|\*\*\*+|___+)/.test(lines[i])) {
        para.push(lines[i]); i++;
      }
      if (para.length) out.push('<p>' + inline(para.join(' '), assetUrl) + '</p>');
      else i++;
    }
    return out.join('\n');
  }

  global.MD = { render: render, escape: esc, inline: inline };
})(window);
