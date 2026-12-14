# HTML PRESENTATION

Thư viện cá nhân để lưu trữ và trình chiếu các bài thuyết trình viết bằng HTML. Website tĩnh, chạy trên GitHub Pages, không cần backend.

## Thêm bài thuyết trình mới

1. Tạo thư mục mới trong `presentations/`, ví dụ `presentations/bai-thuyet-trinh-04/`.
2. Chép file HTML của bài vào đó và đổi tên thành `index.html` (kèm các file ảnh, âm thanh, video nếu có, giữ nguyên đường dẫn tương đối).
3. Thêm ảnh bìa tỷ lệ 16:9 (khuyến nghị 1280x720) với tên `cover.jpg`.
4. Thêm một mục vào `data/presentations.json`:

```json
{
  "id": "bai-thuyet-trinh-04",
  "title": "Tên bài thuyết trình",
  "description": "Mô tả ngắn về nội dung",
  "category": "Tin học",
  "date": "2026-12-14",
  "cover": "presentations/bai-thuyet-trinh-04/cover.jpg",
  "file": "presentations/bai-thuyet-trinh-04/index.html"
}
```

5. Commit và push. Sau khi GitHub Pages triển khai xong (thường 1–2 phút), bài mới tự xuất hiện.

Lưu ý:
- `id` là duy nhất, chỉ dùng chữ thường không dấu, số và dấu gạch ngang. Link chia sẻ là `view.html?id=<id>`.
- Dữ liệu demo có `"demo": true` (hiện nhãn "Dữ liệu demo" trên thẻ). Xóa 3 thư mục `bai-thuyet-trinh-01..03` và 3 mục tương ứng trong JSON khi bạn đã có bài thật.
- Tên file và thư mục phân biệt chữ hoa/chữ thường trên GitHub Pages. Hãy dùng chữ thường.
- JSON không cho phép dấu phẩy thừa ở cuối mục. Dán nội dung vào https://jsonlint.com nếu danh sách không hiện.

## Chạy thử trên máy

Mở thư mục bằng VS Code và dùng Live Server (hoặc chạy `python -m http.server` rồi mở http://localhost:8000). Không mở trực tiếp bằng cách nhấp đúp vào index.html vì trình duyệt chặn đọc file JSON từ ổ đĩa.

## Đưa lên GitHub Pages

1. Tạo repository mới trên GitHub (ví dụ `html-presentation`), chế độ Public.
2. Trong thư mục dự án, chạy:

```bash
git init
git add .
git commit -m "Initial commit: HTML PRESENTATION"
git branch -M main
git remote add origin https://github.com/USERNAME/html-presentation.git
git push -u origin main
```

3. Vào Settings → Pages. Ở Source chọn "Deploy from a branch", Branch `main`, thư mục `/ (root)`, bấm Save.
4. Chờ 1–2 phút. Website sẽ ở địa chỉ `https://USERNAME.github.io/html-presentation/`.
5. Mở `index.html`, thay `USERNAME` và `REPOSITORY` trong hai thẻ `og:url`, `og:image` bằng thông tin thật rồi push lại để ảnh đại diện hiển thị khi chia sẻ.

## Phân quyền và bảo mật

Website không có đăng nhập, upload hay trang quản trị. Chỉ người có quyền ghi vào repository mới thêm, sửa, xóa được bài. Tuy nhiên GitHub Pages là hosting tĩnh công khai: mọi file HTML, ảnh và JSON bạn đưa lên đều có thể bị người khác mở trực tiếp nếu biết đường dẫn. Đừng đưa nội dung cần giữ bí mật lên đây.

## Về Open Graph

Trang `view.html` cập nhật thẻ og theo từng bài bằng JavaScript. Trình duyệt thấy đúng, nhưng một số trình thu thập (Facebook, Zalo, Slack) không chạy JavaScript nên có thể chỉ hiện thông tin chung của site. Muốn mỗi bài có bản xem trước riêng, cần tạo trang tĩnh cho từng bài.
