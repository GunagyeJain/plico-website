// After a Download click: the installer starts downloading (through /download in vercel.json),
// and this note says what to do next, including Windows' SmartScreen warning for an unsigned installer.
// It sits in a corner and never blocks the page. Shared by every page with a Download button.
(function () {
  'use strict';
  var note = null;

  function line(parts) {
    var p = document.createElement('p');
    parts.forEach(function (part) {
      if (typeof part === 'string') { p.appendChild(document.createTextNode(part)); return; }
      var b = document.createElement('b');
      b.textContent = part.bold;
      p.appendChild(b);
    });
    return p;
  }
  function build() {
    var box = document.createElement('div');
    var close = document.createElement('button');
    var phone = line(['On a phone? Plico is for Windows laptops and desktops, so open the file there.']);
    box.className = 'dl-note';
    box.setAttribute('role', 'status');
    box.appendChild(line([{ bold: 'Your download has started.' }, ' Open Plico-setup.exe to install.']));
    box.appendChild(line(['If Windows says "Windows protected your PC", click ', { bold: 'More info' }, ', then ', { bold: 'Run anyway' }, '. The installer isn’t code-signed yet, so Windows doesn’t recognise it.']));
    phone.className = 'phone-line';
    box.appendChild(phone);
    close.type = 'button';
    close.textContent = 'Close';
    close.addEventListener('click', function () { box.hidden = true; });
    box.appendChild(close);
    document.body.appendChild(box);
    return box;
  }
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href="/download"]');
    if (!link) return;
    if (!note) note = build();
    note.hidden = false;
  });
})();
