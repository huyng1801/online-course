# Building Online Course Website System Using Blockchain Technology — Frontend (Next.js 14)

Web client cho hệ thống học trực tuyến. Kết nối tới backend NestJS qua REST,
xử lý đăng ký/đăng nhập có refresh token tự động, tải video lên Cloudinary
trực tiếp bằng signed upload, và xác minh chứng chỉ qua hash blockchain.

## Yêu cầu

- Node.js 20+
- Backend đang chạy ở `http://localhost:4000` (xem `../backend/README.md`)

## Cài đặt

```powershell
cd frontend
copy .env.example .env.local
npm install
npm run dev
```

Mở http://localhost:3000

## Biến môi trường (`.env.local`)

```
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api/v1
```

## Cấu trúc thư mục

```
src/
  app/                 # Next.js App Router (pages)
    (public): page.tsx, courses/, login/, register/, certificates/verify/
    (learner): dashboard/, my-courses/, learn/[courseId]/, tests/[id]/, my-certificates/
    (teacher): teacher/courses/, teacher/courses/new/, teacher/courses/[id]/, teacher/courses/[id]/tests/
    (admin):   admin/, admin/users/, admin/courses/
  components/          # UI dùng chung (Navbar, Footer, AuthGuard, VideoUploader, …)
  lib/
    api/               # Wrapper axios cho từng module backend
    auth/store.ts      # Zustand persisted auth store
    utils.ts, validations.ts
  types/api.ts         # Type chia sẻ với envelope của backend
```

## Tính năng chính

- **Auth**: đăng ký, đăng nhập, refresh token tự động (single-flight) qua axios
  interceptor, lắng nghe sự kiện `oc:auth-expired` để xóa session.
- **Course flow**: duyệt khóa, mua khóa (tạo `Payment` order rồi `pay` rồi `enroll`),
  học từng bài, đánh dấu hoàn thành cập nhật progress.
- **Test**: làm bài kiểm tra, nộp đáp án, hiển thị điểm và trạng thái đạt.
- **Certificate**: học viên cấp chứng chỉ (`/certificates/issue`), xem danh sách,
  ai cũng có thể xác minh tại `/certificates/verify`.
- **Teacher**: tạo/sửa khóa, thêm bài học, upload video lên Cloudinary qua
  signed-upload (XHR + progress), gắn metadata vào lesson, tạo bài kiểm tra.
- **Admin**: tổng quan, quản lý người dùng (vai trò + active), kiểm duyệt khóa học.

## Build production

```powershell
npm run build
npm start
```
