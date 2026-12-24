# CHANGELOG

## v3.2.0 (23/12/2026) — Production & Commercial Upgrade
### Bảo mật & Hạ tầng (P0)
- Xác thực Firebase ID Token phía server (`Authorization: Bearer`) bằng chữ ký RS256 với chứng chỉ công khai của Google (`securetoken@system.gserviceaccount.com`), không lộ secret.
- Bổ sung Rate Limiting trượt theo IP (60 req/phút mặc định) và AI Usage Quota theo ngày/tháng (`FREE`: 25/ngày, `PRO`: 250/ngày, `ENTERPRISE`: 2.000/ngày) kèm ước tính chi phí AI.
- Tự động fallback model Gemini miễn phí (`gemini-3.5-flash-lite` → `gemini-helium` → `gemini-4-hydrogen`) với timeout 18s/model và dọn timer an toàn.
- Bảo vệ `POST /api/alerts/send-bot`, `GET /api/usage/me`, `GET /api/admin/monitoring`, `GET /api/admin/audit-logs`, và `POST /api/payments/payos/create-order` bằng xác thực Firebase ID Token.
- Siết `firestore.rules`: chặn người dùng tự nâng cấp `plan`/`packageId`/`maxJobSlots`, chặn tự tạo giao dịch `status: 'paid'`, chặn tự nâng `subRole` lên quyền admin, bổ sung collection `auditLogs`, `jobReports`, và `accountDeletionRequests`.
- Ghi nhận Audit Log bất biến cho các sự kiện quan trọng (xác thực bị từ chối, vượt quota/rate limit, tạo đơn & webhook PayOS).

### Thanh toán PayOS & Thương mại hóa (P0/P1)
- Bổ sung danh mục gói giá chuẩn phía server (`SERVER_PACKAGE_CATALOG`) — không tin `amountVnd` từ frontend.
- Triển khai `POST /api/payments/payos/create-order`, `POST /api/payments/payos/webhook` (xác minh HMAC-SHA256 `timingSafeEqual` + kiểm tra số tiền + idempotency chống kích hoạt trùng), và `GET /api/payments/payos/status/:orderCode`.
- Sửa `handleCheckoutPackage` trong `App.tsx` luôn tạo đơn `pending` qua backend.

### Phân quyền RBAC, Quyền riêng tư & UI V3.2 (P1/P2)
- Định nghĩa đủ 14 nhóm vai trò (`src/utils/rbac.ts`), ánh xạ an toàn trên role gốc Firebase và 3 hành trình chính.
- Tách rõ môi trường `Demo / Staging / Production` (`src/utils/envMode.ts`).
- Thêm `V32PlatformHubModal.tsx` (chọn vai trò RBAC, theo dõi AI quota thật, quyền hiển thị hồ sơ, xuất dữ liệu JSON, gửi yêu cầu xóa tài khoản, bảng giá PayOS, lớp đồng ý tích hợp hệ sinh thái 6 đối tác, và bảng giám sát/Audit Log cho Admin).

### SEO, Bản đồ miễn phí, Kiểm thử & CI/CD (P1)
- Thêm `public/robots.txt`, `public/sitemap.xml`, dynamic `/api/seo/robots.txt`, `/api/seo/sitemap.xml`, và `src/utils/seo.ts` (`schema.org/JobPosting` JSON-LD + OpenGraph/Canonical động).
- Nâng cấp bản đồ miễn phí 5 lớp (mặc định Esri World Street Map, CARTO Voyager/Dark, Esri Satellite, OSM) và mở rộng toàn bộ 24 tỉnh/thành & KCN + biểu đồ mặt bằng lương khu vực.
- Thêm bộ kiểm thử `tests/v32.test.ts` (7 test cases) và workflow `.github/workflows/ci.yml`.

## v3.1.0 (19/12/2026)
- Bộ lọc KCN thông minh (`LocationPicker`), deep-link `?job=` / `?company=`, tự khóa tin hết hạn, nút gia hạn +30 ngày, phân trang Firestore cursor.

## v3.0.0
- 104 doanh nghiệp, 501 tin tuyển dụng toàn quốc, ảnh doanh nghiệp riêng biệt không trùng lặp, ngày hết hạn tuyển dụng.
