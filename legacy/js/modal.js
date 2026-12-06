(function () {
  'use strict';

  var MAX_QTY = 10;

  var modal = document.getElementById('modal-detail-menu');
  if (!modal) return;

  var elFoto = document.getElementById('detail-foto');
  var elKategori = document.getElementById('detail-kategori');
  var elNama = document.getElementById('detail-nama');
  var elDeskripsi = document.getElementById('detail-deskripsi');
  var elHarga = document.getElementById('detail-harga');
  var elQty = document.getElementById('detail-qty');
  var elMinus = document.getElementById('detail-minus');
  var elPlus = document.getElementById('detail-plus');
  var elSubtotal = document.getElementById('detail-subtotal');
  var elTambah = document.getElementById('detail-tambah');

  if (!elFoto || !elKategori || !elNama || !elDeskripsi || !elHarga ||
      !elQty || !elMinus || !elPlus || !elSubtotal || !elTambah) return;

  var current = null;
  var qty = 1;
  var lastTrigger = null;

  function sedangTerbuka() {
    return modal.classList.contains('is-open');
  }

  function parseHarga(teks) {
    var angka = parseInt(String(teks || '').replace(/[^0-9]/g, ''), 10);
    return isNaN(angka) ? 0 : angka;
  }

  function formatRupiah(n) {
    return 'Rp ' + Number(n).toLocaleString('id-ID');
  }

  function titleCase(teks) {
    return String(teks || '').toLowerCase().replace(/\b\w/g, function (c) {
      return c.toUpperCase();
    });
  }

  function bacaDariKartu(card) {
    var img = card.querySelector('.foto-menu img');
    var namaEl = card.querySelector('.isi-menu h2');
    var kategoriEl = card.querySelector('.isi-menu .kategori');
    var deskripsiEl = card.querySelector('.isi-menu p');
    var hargaEl = card.querySelector('.bagian-bawah .harga');
    if (!namaEl || !hargaEl) return null;

    return {
      nama: namaEl.textContent.trim(),
      kategori: kategoriEl ? kategoriEl.textContent.trim() : '',
      deskripsi: deskripsiEl ? deskripsiEl.textContent.trim() : '',
      harga: parseHarga(hargaEl.textContent),
      foto: img ? img.getAttribute('src') : '',
      fotoAlt: img ? (img.getAttribute('alt') || namaEl.textContent.trim()) : ''
    };
  }

  function updateSubtotal() {
    if (!current) return;
    elQty.value = qty;
    elMinus.disabled = qty <= 1;
    elPlus.disabled = qty >= MAX_QTY;
    elSubtotal.textContent = qty > 1
      ? 'Subtotal: ' + formatRupiah(current.harga * qty) +
        '  (' + qty + ' x ' + formatRupiah(current.harga) + ')'
      : 'Subtotal: ' + formatRupiah(current.harga);
  }

  function isiModal(menu) {
    elKategori.textContent = titleCase(menu.kategori);
    elNama.textContent = menu.nama;
    elDeskripsi.textContent = menu.deskripsi || 'Belum ada deskripsi untuk menu ini.';
    elHarga.textContent = formatRupiah(menu.harga);
    if (menu.foto) {
      elFoto.src = menu.foto;
      elFoto.alt = menu.fotoAlt || menu.nama;
      elFoto.hidden = false;
    } else {
      elFoto.removeAttribute('src');
      elFoto.alt = '';
      elFoto.hidden = true;
    }
    updateSubtotal();
  }

  function buka(card, trigger) {
    var menu = bacaDariKartu(card);
    if (!menu || !menu.harga) return;
    current = menu;
    qty = 1;
    lastTrigger = trigger || card;
    isiModal(menu);
    modal.hidden = false;
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    elTambah.focus();
  }

  function tutup() {
    if (!sedangTerbuka()) return;
    modal.classList.remove('is-open');
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  }


  function tambahKeKeranjang() {
    if (!current) return;

    var cart = {};
    var prices = {};
    try {
      cart = JSON.parse(localStorage.getItem('cart')) || {};
      prices = JSON.parse(localStorage.getItem('cart_prices')) || {};
    } catch (e) {
      cart = {};
      prices = {};
    }

    cart[current.nama] = (cart[current.nama] || 0) + qty;
    prices[current.nama] = current.harga;

    try {
      localStorage.setItem('cart', JSON.stringify(cart));
      localStorage.setItem('cart_prices', JSON.stringify(prices));
    } catch (e) {
    }

    if (typeof window.updateCartCount === 'function') {
      try { window.updateCartCount(); } catch (e) {}
    } else {
      var total = 0;
      Object.keys(cart).forEach(function (k) { total += Number(cart[k]) || 0; });
      document.querySelectorAll('#cart-count').forEach(function (el) {
        el.textContent = total;
      });
    }

    tutup();

    if (typeof window.showToast === 'function') {
      try { window.showToast(current.nama); } catch (e) {}
    }
  }

  document.querySelectorAll('.menu-card').forEach(function (card) {
    var namaEl = card.querySelector('.isi-menu h2');
    var nama = namaEl ? namaEl.textContent.trim() : 'menu ini';

    card.classList.add('menu-card--bisa-detail');
    card.setAttribute('title', 'Klik untuk lihat detail ' + nama);

    var bawah = card.querySelector('.bagian-bawah');
    var btnPesan = card.querySelector('.tombol-pesan');
    if (bawah && btnPesan && !card.querySelector('.detail-btn')) {
      var btnDetail = document.createElement('button');
      btnDetail.type = 'button';
      btnDetail.className = 'detail-btn';
      btnDetail.textContent = 'Detail';
      btnDetail.setAttribute('aria-label', 'Lihat detail ' + nama);
      btnDetail.addEventListener('click', function (e) {
        e.stopPropagation();
        buka(card, btnDetail);
      });
      bawah.insertBefore(btnDetail, btnPesan);
    }

    card.addEventListener('click', function (e) {
      if (e.target.closest('.tombol-pesan, .detail-btn')) return;
      buka(card, card);
    });
  });

  elMinus.addEventListener('click', function () {
    if (qty > 1) { qty -= 1; updateSubtotal(); }
  });

  elPlus.addEventListener('click', function () {
    if (qty < MAX_QTY) { qty += 1; updateSubtotal(); }
  });

  elQty.addEventListener('change', function () {
    var v = parseInt(elQty.value, 10);
    if (isNaN(v) || v < 1) v = 1;
    if (v > MAX_QTY) v = MAX_QTY;
    qty = v;
    updateSubtotal();
  });

  elTambah.addEventListener('click', tambahKeKeranjang);

  modal.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', tutup);
  });

  modal.addEventListener('click', function (e) {
    if (e.target === modal) tutup();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sedangTerbuka()) tutup();
  });
})();