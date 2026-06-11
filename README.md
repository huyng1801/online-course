# Building Online Course Website System Using Blockchain Technology

## 1. Mục tiêu dự án

Xây dựng một nền tảng học trực tuyến theo mô hình LMS với các vai trò Guest, Learner, Teacher và Admin. Hệ thống cho phép giáo viên tạo khóa học, tải video bài giảng lên Cloudinary, học viên đăng ký học, làm bài kiểm tra, nhận chứng chỉ sau khi hoàn thành khóa học, đồng thời lưu hash chứng chỉ lên blockchain để phục vụ xác minh.

Tài liệu này dùng để thống nhất chiến lược phát triển, kiến trúc kỹ thuật và thứ tự triển khai để đội ngũ có thể xây dựng dự án theo từng phase rõ ràng, tránh làm dàn trải.

## 2. Phạm vi chức năng chính

### Vai trò người dùng

- Guest: xem danh sách khóa học, xem chi tiết khóa học.
- Learner: đăng ký tài khoản, đăng nhập, mua hoặc đăng ký khóa học, học bài, làm bài kiểm tra, xem chứng chỉ.
- Teacher: tạo và quản lý khóa học, bài học, bài kiểm tra.
- Admin: quản lý người dùng, kiểm duyệt và quản lý khóa học, theo dõi toàn hệ thống.

### Module nghiệp vụ

- Auth Module
- User Module
- Course Module
- Lesson Module
- Enrollment Module
- Test Module
- Payment Module
- Certificate Module
- Review & Rating Module
- Wishlist Module
- Analytics Module
- Admin Module
- Blockchain Module
- Media Module

## 3. Kiến trúc đề xuất

### Kiểu tổ chức dự án

Đề xuất dùng **một repository chung nhưng tách service rõ ràng theo cấp thư mục**. Dự án sẽ chia thành `frontend/`, `backend/` và `blockchain/` để dễ onboarding, dễ bàn giao và dễ triển khai độc lập.

Nguyên tắc phân chia:

- `frontend/`: chỉ chứa Next.js app, UI, routing, state phía client và logic gọi API.
- `backend/`: chỉ chứa NestJS API, business logic, Prisma, auth, RBAC và tích hợp Cloudinary, blockchain.
- `blockchain/`: chỉ chứa smart contract, script deploy, test contract.
- `docs/`: chỉ chứa tài liệu kỹ thuật, API, roadmap.

### Tech stack

- Frontend: Next.js App Router, TypeScript, Tailwind CSS
- Backend: NestJS, TypeScript
- Database: MySQL
- ORM: Prisma
- Authentication: JWT Access Token + Refresh Token
- Media Storage: Cloudinary
- Blockchain: Solidity + Hardhat + Ethers
- DevOps: PM2, CI/CD
- Package manager đề xuất: `pnpm`

### Cấu trúc thư mục đề xuất

```text
online-course-platform/
  frontend/              # Next.js frontend
    src/
      app/
      components/
      features/
      hooks/
      lib/
      types/
    public/
    .env.local
    package.json
  backend/               # NestJS backend
    src/
      common/
      config/
      modules/
      prisma/
    prisma/
      migrations/
      schema.prisma
      seed.ts
    test/
    .env
    package.json
  blockchain/            # Hardhat + Solidity
    contracts/
    scripts/
    test/
    ignition/
    .env
    package.json
  docs/
    api/                 # tài liệu API
    architecture/        # sơ đồ và quyết định kỹ thuật
    backlog/             # roadmap, phase, task breakdown
  .env.example
  README.md
```

## 4. Nguyên tắc phát triển

- Dùng TypeScript ở toàn bộ frontend, backend và blockchain scripts.
- Mỗi module backend phải tách rõ `controller`, `service`, `dto`, `guards`, `decorators`, `entities` hoặc `mappers`.
- Không để business logic trong controller.
- Luôn validate request bằng DTO và `class-validator`.
- Mật khẩu phải hash bằng `bcrypt` hoặc `argon2`.
- Refresh token cần được lưu an toàn, ưu tiên hash token trước khi lưu DB.
- RBAC phải thực thi ở backend, không chỉ phụ thuộc frontend.
- Mọi API thay đổi dữ liệu phải yêu cầu xác thực và phân quyền phù hợp.
- Video bài giảng được lưu trên Cloudinary, hệ thống chỉ lưu metadata và đường dẫn cần thiết trong database.
- Upload video nên dùng signed upload để frontend upload trực tiếp lên Cloudinary, tránh đẩy file lớn qua API backend.
- Chứng chỉ blockchain chỉ lưu hash, không lưu dữ liệu nhạy cảm trực tiếp on-chain.

## 5. Kiến trúc backend

### Cấu trúc backend NestJS đề xuất

```text
backend/
  src/
    main.ts
    app.module.ts
    common/
      decorators/
      filters/
      guards/
      interceptors/
      pipes/
      utils/
    config/
      app.config.ts
      auth.config.ts
      database.config.ts
      blockchain.config.ts
      media.config.ts
    modules/
      auth/
        auth.controller.ts
        auth.service.ts
        auth.module.ts
        dto/
        strategies/
        guards/
      users/
      courses/
      lessons/
      enrollments/
      tests/
      payments/
      certificates/
      admin/
      blockchain/
      media/
    prisma/
      prisma.service.ts
      prisma.module.ts
  prisma/
    schema.prisma
    migrations/
    seed.ts
  test/
```

### Chiến lược lưu video với Cloudinary

Video lesson sẽ được lưu trên Cloudinary thay vì lưu local trong server hoặc lưu blob trực tiếp trong database.

Luồng đề xuất:

1. Teacher tạo lesson hoặc mở form upload video.
2. Frontend gọi backend để lấy thông tin signed upload hoặc chữ ký upload.
3. Frontend upload video trực tiếp lên Cloudinary với `resource_type=video`.
4. Cloudinary trả về `public_id`, `secure_url`, `duration`, `format`, `bytes`, `thumbnail`.
5. Frontend hoặc backend gửi metadata này về API lesson để lưu vào database.
6. Learning page dùng `secure_url` hoặc transformation URL từ Cloudinary để phát video.

Lợi ích của hướng này:

- Giảm tải cho backend vì không phải stream file lớn.
- Tận dụng CDN và khả năng delivery của Cloudinary.
- Dễ quản lý thumbnail, duration, format và transformation.
- Dễ mở rộng sang adaptive streaming hoặc watermark về sau.

### Quy tắc API

- Prefix toàn bộ API: `/api/v1`
- Trả response thống nhất theo cấu trúc:

```json
{
  "success": true,
  "message": "Request processed successfully",
  "data": {},
  "meta": {}
}
```

- Dùng HTTP status code chuẩn:
  - `200` cho truy vấn thành công
  - `201` cho tạo mới thành công
  - `400` cho dữ liệu đầu vào sai
  - `401` cho chưa xác thực
  - `403` cho không đủ quyền
  - `404` cho không tìm thấy tài nguyên
  - `409` cho xung đột dữ liệu

### API ưu tiên triển khai

#### Auth

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/refresh`
- `GET /api/v1/auth/profile`

#### Courses

- `GET /api/v1/courses`
- `GET /api/v1/courses/:id`
- `POST /api/v1/courses`
- `PUT /api/v1/courses/:id`
- `DELETE /api/v1/courses/:id`

#### Lessons và Media

- `POST /api/v1/media/videos/sign-upload`
- `POST /api/v1/lessons`
- `PUT /api/v1/lessons/:id`
- `DELETE /api/v1/lessons/:id`
- `PATCH /api/v1/lessons/:id/video`

#### Enrollments

- `POST /api/v1/enrollments`
- `GET /api/v1/enrollments/my-courses`

#### Tests

- `POST /api/v1/tests`
- `GET /api/v1/tests/:id`
- `POST /api/v1/tests/:id/submit`

#### Certificates

- `POST /api/v1/certificates/issue`
- `GET /api/v1/certificates/verify/:hash`
- `GET /api/v1/certificates/my-certificates`

## 6. Chiến lược thiết kế cơ sở dữ liệu

### Prisma model cốt lõi

Hệ thống nên bắt đầu với các bảng chính sau:

- `User`
- `Course`
- `Lesson`
- `Enrollment`
- `Test`
- `Question`
- `Answer`
- `TestSubmission`
- `Certificate`
- `Payment`
- `RefreshToken`

Trong đó `Lesson` nên có thêm metadata phục vụ phát video từ Cloudinary như:

- `videoPublicId`
- `videoUrl`
- `thumbnailUrl`
- `durationSeconds`
- `assetStatus`

### Quan hệ dữ liệu chính

- Một `User` có thể là teacher của nhiều `Course`.
- Một `Course` có nhiều `Lesson`.
- Một `User` có thể enroll nhiều `Course` thông qua `Enrollment`.
- Một `Course` có thể có một hoặc nhiều `Test`.
- Một `Test` có nhiều `Question`.
- Một `Question` có nhiều `Answer`.
- Một `User` có nhiều `TestSubmission`.
- Một `Certificate` gắn với một `User` và một `Course`.
- Một `Payment` gắn với người học và khóa học hoặc đơn hàng tương ứng.

### Ràng buộc và index nên có

- Unique email cho `User.email`
- Composite unique cho `Enrollment(userId, courseId)`
- Index cho `Course.teacherId`
- Index cho `Lesson.courseId`
- Unique hoặc index phù hợp cho `Lesson.videoPublicId`
- Index cho `Certificate.userId`, `Certificate.courseId`, `Certificate.hash`
- Unique cho `Certificate.hash`
- Index cho `Payment.userId`, `Payment.courseId`, `Payment.status`

### Nguyên tắc lưu trữ video

- Chỉ lưu metadata video trong database, không lưu file nhị phân.
- `videoPublicId` là khóa tham chiếu chính sang tài nguyên trên Cloudinary.
- Khi teacher thay video lesson, cần xóa hoặc archive video cũ trên Cloudinary theo chính sách vận hành.
- Khi xóa lesson, cần xử lý đồng bộ tài nguyên Cloudinary để tránh rác storage.

### Quy tắc dữ liệu quan trọng

- Không cấp chứng chỉ nếu chưa hoàn thành khóa học.
- Không cho enroll trùng khóa học.
- Không cho teacher sửa khóa học của người khác.
- Không cho học viên submit bài kiểm tra nếu chưa enroll.

## 7. Chiến lược blockchain cho chứng chỉ

### Mục tiêu

Blockchain chỉ đóng vai trò lưu bằng chứng xác thực chứng chỉ. Dữ liệu đầy đủ của chứng chỉ vẫn được quản lý ở backend và database.

### Luồng phát hành chứng chỉ

1. Backend xác định học viên đã hoàn thành khóa học.
2. Hệ thống tạo dữ liệu chứng chỉ gồm `userId`, `courseId`, `issuedAt` và một `certificateCode`.
3. Backend tạo `SHA256 hash` từ dữ liệu chứng chỉ chuẩn hóa.
4. Backend gọi smart contract `issueCertificate(hash)`.
5. Blockchain trả về `txHash`.
6. Backend lưu `hash` và `txHash` vào bảng `Certificate`.
7. Frontend hiển thị chứng chỉ và hỗ trợ verify.

### Hàm Solidity cần có

- `issueCertificate(bytes32 certificateHash)`
- `verifyCertificate(bytes32 certificateHash)`

### Quy tắc bảo mật blockchain

- Chỉ ví của hệ thống hoặc owner contract được phép gọi `issueCertificate`.
- Không lưu email, họ tên đầy đủ hoặc dữ liệu riêng tư trực tiếp lên chain.
- Dùng biến môi trường để quản lý private key ở môi trường local và production.

## 8. Chiến lược frontend

### Các màn hình cần có

- Trang chủ
- Danh sách khóa học
- Chi tiết khóa học
- Trang học tập
- Trang làm bài kiểm tra
- Hồ sơ cá nhân
- Trang quản trị Admin
- Trang quản lý khóa học cho Teacher
- Trang xác minh chứng chỉ
- Màn hình upload lesson video bằng Cloudinary cho Teacher

### Cấu trúc frontend đề xuất

```text
frontend/
  src/
    app/
      (public)/
      (auth)/
      (dashboard)/
      admin/
      teacher/
      courses/
      profile/
    components/
      common/
      layout/
      course/
      certificate/
      form/
    features/
      auth/
      courses/
      learning/
      tests/
      certificates/
      admin/
    lib/
      api/
      auth/
      utils/
      validations/
    hooks/
    types/
  public/
```

### Định hướng UI

- Giao diện hiện đại, sáng sủa, tập trung vào trải nghiệm học tập.
- Ưu tiên responsive cho desktop và mobile.
- Tách layout rõ cho public, learner, teacher, admin.
- Dùng server components cho trang dữ liệu tĩnh hoặc SSR phù hợp.
- Dùng client components cho form, video player, test interaction.
- Form upload video cần hiển thị rõ tiến trình upload, trạng thái xử lý video và thumbnail preview từ Cloudinary.

## 9. Chiến lược bảo mật

### Authentication và session

- Access token sống ngắn.
- Refresh token sống dài hơn và được rotate.
- Lưu refresh token dưới dạng hash trong database.
- Khi logout phải revoke refresh token.

### Validation

- Validate toàn bộ input ở backend.
- Frontend validate để cải thiện UX nhưng không thay thế backend validation.
- Sanitize query string cho search và filter.
- Validate MIME type, dung lượng file và chỉ cho phép signed upload với teacher hoặc admin.

### Authorization

- Sử dụng `JwtAuthGuard` kết hợp `RolesGuard`.
- Phân quyền theo role và ownership.
- Teacher chỉ thao tác trên tài nguyên do mình tạo.

### Bảo vệ dữ liệu

- Hash password bằng `argon2` hoặc `bcrypt`.
- Dùng `helmet`, `cors`, `rate limiting` cho API.
- Không trả lỗi quá chi tiết với thông tin nhạy cảm.
- Không expose `api_secret` của Cloudinary ra frontend, chỉ backend được phép ký upload request.

## 10. Chiến lược kiểm thử

### Backend

- Unit test cho service quan trọng: auth, certificate, test grading.
- Integration test cho auth flow, enroll flow, issue certificate flow.
- E2E test cho REST API chính.

### Frontend

- Component test cho form quan trọng.
- E2E test cho đăng nhập, enroll course, submit test, verify certificate.

### Blockchain

- Unit test smart contract với Hardhat.
- Test case cho issue và verify certificate.
- Test quyền owner khi phát hành chứng chỉ.

## 11. Chiến lược môi trường chạy local

### Dịch vụ local tối thiểu

- `web`: Next.js frontend
- `api`: NestJS backend
- `mysql`: MySQL database
- `chain`: Hardhat node hoặc service chạy script deploy cục bộ

Cloudinary là dịch vụ SaaS bên ngoài nên không cần service local riêng.

### Tệp môi trường đề xuất

- `.env.example`
- `backend/.env`
- `frontend/.env.local`
- `blockchain/.env`

### Biến môi trường cốt lõi

- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `JWT_ACCESS_EXPIRES_IN`
- `JWT_REFRESH_EXPIRES_IN`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_FOLDER`
- `BLOCKCHAIN_RPC_URL`
- `BLOCKCHAIN_PRIVATE_KEY`
- `CERTIFICATE_CONTRACT_ADDRESS`
- `NEXT_PUBLIC_API_URL`

## 12. Roadmap phát triển theo phase

### Phase 0: Khởi tạo nền tảng

Mục tiêu:

- Khởi tạo cấu trúc root gồm `frontend/`, `backend/`, `blockchain/`
- Cấu hình lint, format cho từng service
- Khởi tạo Next.js, NestJS, Prisma, Hardhat
- Cấu hình Cloudinary cho upload video lesson
- Cấu hình môi trường local MySQL + PM2

Kết quả cần đạt:

- Chạy được `web`, `api`, `mysql` ở local
- Prisma kết nối DB thành công
- Hardhat compile contract thành công

### Phase 1: Phân tích domain và schema dữ liệu

Mục tiêu:

- Chốt entity và relation
- Viết Prisma schema
- Tạo migration đầu tiên
- Seed dữ liệu cơ bản

Kết quả cần đạt:

- Có schema ổn định cho User, Course, Lesson, Enrollment, Test, Certificate
- Query thử nghiệm thành công

### Phase 2: Auth + RBAC

Mục tiêu:

- Register, login, logout, refresh token
- JWT guard, roles guard
- Profile API

Kết quả cần đạt:

- Phân quyền guest, learner, teacher, admin hoạt động đúng
- Refresh token rotation hoạt động ổn định

### Phase 3: Course + Lesson + Enrollment

Mục tiêu:

- Teacher tạo và quản lý khóa học
- Teacher upload và quản lý video lesson trên Cloudinary
- Học viên xem khóa học và enroll
- Học viên xem lesson trong khóa đã đăng ký

Kết quả cần đạt:

- Có luồng học tập cơ bản hoàn chỉnh

### Phase 4: Test + Auto grading

Mục tiêu:

- Teacher tạo test, question, answer
- Học viên submit test
- Hệ thống tự chấm điểm

Kết quả cần đạt:

- Có thể xác định course completion dựa trên rule nghiệp vụ

### Phase 5: Payment với ZaloPay

Mục tiêu:

- Tạo order
- Tạo URL thanh toán ZaloPay và xác thực callback/return
- Giữ mock payment cho demo local khi chưa có credential sandbox
- Chỉ cho enroll sau khi payment thành công với khóa học trả phí

Kết quả cần đạt:

- Luồng thanh toán sandbox hoạt động end-to-end và backend là nơi duy nhất xác nhận trạng thái thanh toán

### Phase 6: Certificate + Blockchain

Mục tiêu:

- Tạo chứng chỉ khi hoàn thành khóa học
- Sinh hash và ghi lên smart contract
- Lưu `txHash` vào DB
- Hỗ trợ verify chứng chỉ
- Xuất PDF chứng chỉ kèm QR code dẫn tới trang verify public

Kết quả cần đạt:

- Có luồng issue và verify chứng chỉ end-to-end

### Phase 7: Admin dashboard

Mục tiêu:

- Quản lý user
- Quản lý và kiểm duyệt course với moderation log
- Thống kê cơ bản

Kết quả cần đạt:

- Admin kiểm soát được dữ liệu trọng yếu của hệ thống

### Phase 8: Review, wishlist, analytics

Mục tiêu:

- Learner thêm course vào wishlist
- Learner review/rating course sau khi enroll
- Teacher xem analytics về course, enrollment, doanh thu, certificate, rating và test

Kết quả cần đạt:

- Hệ thống có đủ trải nghiệm LMS hoàn chỉnh hơn cho learner, teacher và admin

### Phase 9: Hardening + release

Mục tiêu:

- Tối ưu performance
- Bổ sung test coverage
- Hoàn thiện logging, error handling, monitoring
- Chuẩn bị CI/CD

Kết quả cần đạt:

- Sẵn sàng demo hoặc release bản đầu tiên

## 13. Thứ tự ưu tiên triển khai thực tế

Để tránh phụ thuộc chéo và giảm rủi ro, nên phát triển theo thứ tự sau:

1. Thiết lập cấu trúc `frontend/`, `backend/`, `blockchain/`
2. Prisma schema và migration
3. Auth + RBAC
4. Course + Lesson + Enrollment
5. Test + grading
6. Payment ZaloPay + mock fallback
7. Certificate + blockchain
8. Admin dashboard + moderation log
9. Review/rating/wishlist + teacher analytics
10. Test và CI/CD


## 14. Phân rã công việc theo team

### Backend team

- Thiết kế schema Prisma
- Xây dựng REST API
- Auth, RBAC, validation, business rules
- Tích hợp blockchain service

### Frontend team

- Thiết kế layout, route, component system
- Tích hợp API
- Xây dựng learner flow, teacher flow, admin flow

### Blockchain team

- Viết và test smart contract
- Viết script deploy bằng Hardhat
- Phối hợp backend để issue và verify certificate

### DevOps team

- Quản lý process local bằng PM2
- CI cho lint, test, build
- Chuẩn bị môi trường staging hoặc production

## 15. Định nghĩa hoàn thành cho MVP

Một bản MVP được xem là hoàn thành khi đáp ứng đủ các điều kiện sau:

- Người dùng có thể đăng ký, đăng nhập và phân quyền đúng vai trò.
- Teacher có thể tạo course và lesson.
- Learner có thể enroll course và học bài.
- Learner có thể thanh toán course trả phí qua ZaloPay hoặc mock local fallback.
- Learner có thể làm bài kiểm tra và được chấm điểm tự động.
- Hệ thống cấp chứng chỉ khi hoàn thành khóa học.
- Hash chứng chỉ được ghi lên blockchain thành công.
- Người dùng có thể verify chứng chỉ qua hash/code và tải PDF chứng chỉ có QR verify.
- Learner có wishlist và review/rating; Teacher có analytics; Admin có moderation log.
- Toàn bộ hệ thống chạy ổn định ở local bằng MySQL + PM2 (không Docker).

## 16. Kế hoạch khởi tạo dự án

Khi bắt đầu implementation, có thể triển khai theo các bước sau:

1. Tạo các thư mục gốc `frontend/`, `backend/`, `blockchain/`, `docs/`.
2. Khởi tạo `frontend/` bằng Next.js App Router với TypeScript.
3. Khởi tạo `backend/` bằng NestJS với TypeScript.
4. Khởi tạo `blockchain/` bằng Hardhat + TypeScript.
5. Cấu hình Prisma và MySQL trong `backend/`.
6. Tạo migration đầu tiên.
7. Cấu hình PM2 cho `frontend`, `backend` và kết nối `mysql`.
8. Triển khai Phase 2 trở đi theo roadmap ở trên.

## 17. Hướng mở rộng sau MVP

- Hoàn thiện production settlement cho ZaloPay với merchant credential thật.
- Tối ưu video delivery hơn nữa bằng transformation, adaptive bitrate hoặc watermark của Cloudinary.
- Thêm thông báo email khi hoàn thành khóa học.
- Tích hợp AI hỗ trợ học tập hoặc gợi ý khóa học.
- Bổ sung browser E2E bằng Playwright cho toàn bộ luồng demo.

## 18. Kết luận

Chiến lược phù hợp nhất cho dự án này là xây dựng theo **phase rõ ràng, ưu tiên nền tảng trước, nghiệp vụ cốt lõi sau, blockchain tích hợp ở giai đoạn đủ dữ liệu hoàn thành khóa học**. Cách tiếp cận này giúp đội ngũ giảm rủi ro kỹ thuật, kiểm soát phạm vi MVP tốt hơn và giữ được chất lượng kiến trúc ngay từ đầu.
