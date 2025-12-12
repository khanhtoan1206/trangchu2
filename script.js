$(function () {
    const isAdminView = $('#add-tour-btn').length > 0;
    const API_URL = "https://6921c4d2512fb4140be148ea.mockapi.io/api/khanhtoan/tour";

    let tours = [];
    let favorites = isAdminView ? [] : (JSON.parse(localStorage.getItem('favoriteTours')) || []);


    const translations = {
        vi: {
            popular_tours: "CÁC TOUR PHỔ BIẾN NHẤT",
            favorites: "Yêu thích",
            favorites_list: "Danh sách Tour Yêu thích",
            destination_label: "Địa điểm",
            price_label: "Giá (tất cả)",
            price_asc: "Giá tăng dần",
            price_desc: "Giá giảm dần",
            search_btn: "Tìm",
            reset_btn: "Reset",
            placeholder_name: "Tên Tour",
            placeholder_duration: "Thời lượng (ngày)",
            see_tours: "XEM TOURS",
            view_detail: "Xem chi tiết",
            order_now: "Đặt ngay",
            remove: "Xóa",
            your_note: "Ghi chú của bạn",
            contact: "Liên hệ",
            follow: "Theo dõi",
            hero_sub: "Khám phá vẻ đẹp Việt Nam",
            hero_title: "Với các Tour Du lịch trọn gói",
            hero_sub2: "Hành trình của bạn",
            hero_title2: "Đang chờ đợi",
            book_now: "ĐẶT NGAY"
        },
        en: {
            popular_tours: "POPULAR TOURS",
            favorites: "Favorites",
            favorites_list: "Favorite Tours",
            destination_label: "Destination",
            price_label: "Price (all)",
            price_asc: "Price ascending",
            price_desc: "Price descending",
            search_btn: "Search",
            reset_btn: "Reset",
            placeholder_name: "Tour name",
            placeholder_duration: "Duration (days)",
            see_tours: "SEE TOURS",
            view_detail: "View details",
            order_now: "Book now",
            remove: "Remove",
            your_note: "Your note",
            contact: "Contact",
            follow: "Follow",
            hero_sub: "Discover Vietnam's beauty",
            hero_title: "With complete travel packages",
            hero_sub2: "Your journey",
            hero_title2: "is waiting",
            book_now: "BOOK NOW"
        }
    };

  
    function formatVND(price) {
        if (typeof price !== 'number' || isNaN(price)) return '0 VNĐ';
        return price.toLocaleString('vi-VN') + ' VNĐ';
    }

    function showToast(title, message, type = "success") {
        $('#toast-title').text(title);
        $('#toast-body').text(message);
        const header = $('#liveToast .toast-header');
        header.removeClass('bg-success bg-danger bg-info');
        if (type === "success") header.addClass('bg-success');
        if (type === "error") header.addClass('bg-danger');
        if (type === "info") header.addClass('bg-info');
        const toastEl = document.getElementById("liveToast");
        const toast = new bootstrap.Toast(toastEl);
        toast.show();
    }


    if (!isAdminView) {
        function updateLocalStorage() {
            localStorage.setItem('favoriteTours', JSON.stringify(favorites));
            renderFavorites();
            updateFavCount();
        }
        function updateFavCount() {
            $('#fav-count').text(favorites.length);
        }
    }

    async function fetchTours() {
        try {
            const res = await fetch(API_URL);
            tours = await res.json();
            tours = tours.map(t => ({ ...t, id: parseInt(t.id), price: parseFloat(t.price) || 0 }));
            applyFilters();
            populateDestinationFilter();
        } catch (err) {
            console.error("Lỗi API:", err);
            $('#tour-list').html(`<div class="col-12 text-center text-danger">Không thể kết nối API.</div>`);
        }
    }

    async function saveTour(tourData, isEdit) {
        if (!isAdminView) return;
        let url = API_URL, method = "POST";
        if (isEdit) { url = `${API_URL}/${tourData.id}`; method = "PUT"; }
        try {
            const res = await fetch(url, {
                method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(tourData)
            });
            if (!res.ok) throw new Error("Lỗi lưu dữ liệu");
            await fetchTours();
            showToast("Thành công", isEdit ? "Cập nhật tour thành công!" : "Thêm tour mới thành công!");
            $('#tourModal').modal('hide');
        } catch (err) {
            console.error(err); showToast("Lỗi", "Không thể lưu tour!", "error");
        }
    }
    async function deleteTour(id) {
        if (!isAdminView) return;
        if (!confirm("Bạn chắc chắn muốn xóa?")) return;
        try {
            const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
            if (!res.ok) throw new Error("Lỗi xóa");
            if (!isAdminView) favorites = favorites.filter(f => f.id !== id);
            await fetchTours();
            showToast("Đã xóa", "Xóa tour thành công!", "error");
        } catch (err) {
            showToast("Lỗi", "Không thể xóa tour!", "error");
        }
    }

    function getRating(id) {
        const ratings = JSON.parse(localStorage.getItem("tourRatings") || "{}");
        return ratings[id] || 0;
    }
    function saveRating(id, value) {
        const ratings = JSON.parse(localStorage.getItem("tourRatings") || "{}");
        ratings[id] = value;
        localStorage.setItem("tourRatings", JSON.stringify(ratings));
        renderTours(tours);
    }
    function renderStarsInline(id) {
        const rating = getRating(id);
        let html = `<span class="me-2 small text-muted">`;
        for (let i = 1; i <= 5; i++) {
            html += `<span class="star ${i <= rating ? "active" : ""}" data-value="${i}" data-id="${id}">★</span>`;
        }
        html += `</span>`;
        return html;
    }

    function populateDestinationFilter() {
        const ds = [...new Set(tours.map(t => t.destination).filter(Boolean))];
        const select = $('#destination-filter');
        select.find("option:not(:first)").remove();
        ds.forEach(d => select.append(`<option value="${d}">${d}</option>`));
    }

    function renderFavorites() {
        if (isAdminView) return;
        const list = $('#favorite-list');
        list.empty();
        if (!favorites.length) {
            list.html(`<li class="list-group-item text-center text-muted">${translate('favorites_empty')}</li>`);
            return;
        }
        favorites.forEach(f => {
            const t = tours.find(x => x.id === f.id);
            if (!t) return;
            list.append(`
                <li class="list-group-item d-flex justify-content-between align-items-start">
                  <div>
                    <strong>${t.title}</strong> - ${t.destination}<br/>
                    ${formatVND(t.price)}
                    <textarea class="form-control form-control-sm mt-2 favorite-note" data-id="${t.id}" placeholder="${translate('your_note')}">${f.note || ""}</textarea>
                  </div>
                  <div>
                    <button class="btn btn-danger btn-sm remove-favorite-btn" data-id="${t.id}">${translate('remove')}</button>
                  </div>
                </li>
            `);
        });
    }

    function renderTours(list) {
        const box = $('#tour-list');
        box.empty();

        if (!list.length) {
            box.html(`<div class="col-12 text-center text-muted">${translate('no_tours')}</div>`);
            return;
        }

        list.forEach(tour => {
            const isFav = favorites.some(f => f.id === tour.id);
            const favClass = isFav ? "active" : "";
            let imageSrc = (tour.image || '').trim() || `https://picsum.photos/400/200?random=${tour.id}`;
            const card = $(`
                <div class="col" data-aos="fade-up">
                  <div class="card h-100 tour-card position-relative">
                    <img src="${imageSrc}" class="card-img-top" onerror="this.src='https://placehold.co/400x200?text=No+Image'"/>
                    ${isAdminView ? '' : `<button class="favorite-btn btn ${favClass}" data-id="${tour.id}"><i class="fas fa-heart"></i></button>`}
                    <div class="card-body">
                      <h5 class="card-title">${tour.title}</h5>
                      <p class="text-muted"><i class="fas fa-map-marker-alt text-info"></i> ${tour.destination || '-'}</p>
                      <p class="product-price"><i class="fas fa-money-bill-wave text-success"></i> <strong>${formatVND(tour.price)}</strong></p>
                      <p class="product-duration"><i class="fas fa-clock text-info"></i> ${tour.duration || 0} ngày</p>
                      <p class="small text-truncate">${tour.description || ''}</p>
                      <div class="d-flex justify-content-between align-items-center mt-3">
                        <div>${renderStarsInline(tour.id)}</div>
                        <div>
                          ${isAdminView ? `<button class="btn btn-info btn-sm edit-tour-btn" data-id="${tour.id}">Sửa</button>
                                           <button class="btn btn-danger btn-sm delete-tour-btn" data-id="${tour.id}">Xóa</button>`
                                     : `<a href="#" class="btn btn-sm btn-outline-primary detail-btn" data-id="${tour.id}">${translate('view_detail')}</a>
                                        <a href="#" class="btn btn-sm btn-success order-btn" data-id="${tour.id}">${translate('order_now')}</a>`}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
            `);
            box.append(card);
        });
        AOS.refresh();
    }

    function applyFilters() {
        let list = [...tours];
        const name = $('#tour-name-search').val().toLowerCase();
        const duration = parseInt($('#duration-search').val());
        const dest = $('#destination-filter').val();
        const sort = $('#price-filter').val();

        list = list.filter(t =>
            (t.title || '').toLowerCase().includes(name) &&
            (!duration || t.duration === duration) &&
            (!dest || t.destination === dest)
        );
        if (sort === "asc") list.sort((a,b)=>a.price - b.price);
        if (sort === "desc") list.sort((a,b)=>b.price - a.price);

        renderTours(list);
    }
    function resetFilters() {
        $('#tour-name-search').val('');
        $('#duration-search').val('');
        $('#destination-filter').val('');
        $('#price-filter').val('');
        applyFilters();
    }

    $(document).on('click', '.favorite-btn', function(e){
        e.stopPropagation();
        const id = $(this).data('id');
        const isFav = favorites.some(f => f.id === id);
        if (isFav) {
            favorites = favorites.filter(f => f.id !== id);
            $(this).removeClass('active');
        } else {
            favorites.push({ id, note: '' });
            $(this).addClass('active');
        }
        updateLocalStorage();
    });

    $('#favorite-list').on('click', '.remove-favorite-btn', function(){
        const id = $(this).data('id');
        favorites = favorites.filter(f => f.id !== id);
        updateLocalStorage();
        renderTours(tours);
    });

    $('#favorite-list').on('change', '.favorite-note', function(){
        const id = $(this).data('id');
        const note = $(this).val();
        const idx = favorites.findIndex(f => f.id === id);
        if (idx !== -1) {
            favorites[idx].note = note;
            updateLocalStorage();
        }
    });

    $(document).on('click', '.star', function(){
        const value = $(this).data('value');
        const id = $(this).data('id');
        saveRating(id, value);
    });

    $('#tour-list').on('click', '.edit-tour-btn', function(){
        const id = $(this).data('id');
        const t = tours.find(x=>x.id === id);
        showToast('Info', 'Sửa tour: ' + (t?.title || id), 'info');
    });
    $('#tour-list').on('click', '.delete-tour-btn', function(){
        const id = $(this).data('id');
        deleteTour(id);
    });

    $('#apply-filter-btn').click(applyFilters);
    $('#reset-filter-btn').click(resetFilters);
    fetchTours();
    const darkToggle = $("#dark-mode-toggle");
    if (localStorage.getItem("darkMode") === "on") {
        $("body").addClass("dark-mode");
        darkToggle.text(" Light Mode");
    }
    darkToggle.on('click', function(){
        $("body").toggleClass("dark-mode");
        const isDark = $("body").hasClass("dark-mode");
        darkToggle.text(isDark ? " Light Mode" : " Dark Mode");
        localStorage.setItem("darkMode", isDark ? "on" : "off");
    });
    function translate(key) {
        const lang = localStorage.getItem('language') || 'vi';
        return (translations[lang] && translations[lang][key]) ? translations[lang][key] : key;
    }

    function applyLanguage(lang) {
        $("[data-i18n]").each(function(){
            const k = $(this).data('i18n');
            if (translations[lang] && translations[lang][k]) $(this).text(translations[lang][k]);
        });
        $("[data-i18n-placeholder]").each(function(){
            const k = $(this).data('i18n-placeholder');
            if (translations[lang] && translations[lang][k]) $(this).attr('placeholder', translations[lang][k]);
        });
        $('#destination-filter option:first').text(translations[lang].destination_label || 'Địa điểm');
        $('#price-filter option:first').text(translations[lang].price_label || 'Giá (tất cả)');
        localStorage.setItem('language', lang);
        renderTours(tours);
    }
    const savedLang = localStorage.getItem('language') || 'vi';
    $('#language-switcher').val(savedLang);
    applyLanguage(savedLang);

    $('#language-switcher').change(function(){
        const lang = $(this).val();
        applyLanguage(lang);
    });

    $(function(){ $('#year').text((new Date()).getFullYear()); });
    translations.vi.favorites_empty = "Chưa có tour yêu thích";
    translations.vi.no_tours = "Không có tour nào.";
    translations.vi.your_note = translations.vi.your_note || "Ghi chú của bạn";
    translations.en.favorites_empty = "No favorite tours yet.";
    translations.en.no_tours = "No tours found.";
    translations.en.your_note = translations.en.your_note || "Your note";

    if (!isAdminView) { renderFavorites(); updateLocalStorage(); }

}); 
  AOS.init({once: true});