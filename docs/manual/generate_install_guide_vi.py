"""
Tạo tài liệu hướng dẫn cài đặt chi tiết (DOCX + PDF) cho dự án Online Course.
Chạy:
  python docs/manual/generate_install_guide_vi.py
"""
from __future__ import annotations

from datetime import datetime
from pathlib import Path

from docx import Document
from docx.enum.text import WD_PARAGRAPH_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[2]
MANUAL_DIR = ROOT / "docs" / "manual"
DOCX_PATH = MANUAL_DIR / "huong-dan-cai-dat-online-course-blockchain-vi.docx"
PDF_PATH = MANUAL_DIR / "huong-dan-cai-dat-online-course-blockchain-vi.pdf"

TOC_ENTRIES = [
    "1. Mục tiêu tài liệu",
    "2. Tổng quan kiến trúc source code",
    "3. Yêu cầu trước khi cài đặt",
    "4. Cài phần mềm nền",
    "5. Tải source code về máy",
    "6. Cấu hình MySQL",
    "7. Cấu hình backend/.env",
    "8. Cài backend + Prisma + seed",
    "9. Cấu hình frontend/.env.local",
    "10. Cài frontend và mở web",
    "11. Cấu hình blockchain local (tùy chọn)",
    "12. Chạy production bằng PM2",
    "13. Kiểm tra sau cài đặt",
    "14. Tài khoản demo sau khi seed",
    "15. Kiểm thử nhanh",
    "16. Lỗi thường gặp và cách xử lý",
    "17. Checklist hoàn tất",
]

PROJECT_TREE = """online-course-platform/
  .env.example
  ecosystem.config.cjs
  README.md
    backend/      # NestJS API + Prisma + MySQL + JWT + Cloudinary + ZaloPay
  frontend/     # Next.js web app
  blockchain/   # Hardhat + Solidity + script deploy/export ABI
  docs/         # tài liệu, ảnh chụp, file PDF/DOCX
"""

BACKEND_ENV_EXAMPLE = """NODE_ENV=development
PORT=4000
API_PREFIX=api/v1
CORS_ORIGIN=http://127.0.0.1:3000,http://localhost:3000
THROTTLE_TTL=60
THROTTLE_LIMIT=120

DATABASE_URL=mysql://root:mat_khau_mysql@127.0.0.1:3307/online_course

JWT_ACCESS_SECRET=thay-bang-chuoi-bi-mat-manh
JWT_REFRESH_SECRET=thay-bang-chuoi-bi-mat-manh-khac
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=12

CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
CLOUDINARY_FOLDER=online-course/lessons
CLOUDINARY_UPLOAD_PRESET=

BLOCKCHAIN_ENABLED=false
BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545
BLOCKCHAIN_CHAIN_ID=31337
CERTIFICATE_CONTRACT_ADDRESS=
BLOCKCHAIN_PRIVATE_KEY=
CERTIFICATE_FALLBACK_WALLET=
EMPLOYER_PROOF_SECRET=doi-secret-rieng-cho-employer-proof

ZALOPAY_APP_ID=your-zalopay-app-id
ZALOPAY_KEY1=your-zalopay-key1
ZALOPAY_KEY2=your-zalopay-key2
ZALOPAY_CREATE_ORDER_URL=https://sb-openapi.zalopay.vn/v2/create
ZALOPAY_CALLBACK_URL=http://127.0.0.1:4000/api/v1/payments/zalopay/callback
ZALOPAY_REDIRECT_URL=http://127.0.0.1:3000/payments/zalopay-return
ZALOPAY_TEST_MODE=true
FRONTEND_URL=http://127.0.0.1:3000
"""

FRONTEND_ENV_EXAMPLE = """NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:4000/api/v1
NEXT_PUBLIC_API_URL=http://127.0.0.1:4000/api/v1
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your-cloud-name
NEXT_PUBLIC_BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545
NEXT_PUBLIC_CERTIFICATE_CONTRACT_ADDRESS=
NEXT_PUBLIC_E2E_FAKE_PAYMENTS=true
"""

BLOCKCHAIN_ENV_EXAMPLE = """SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
BLOCKCHAIN_PRIVATE_KEY=0xprivate-key-cua-vi-deploy
CERTIFICATE_CONTRACT_ADDRESS=
"""

MYSQL_CREATE_DATABASE = """mysql -u root -P 3307 -p

CREATE DATABASE online_course
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

EXIT;
"""

MYSQL_CREATE_DEDICATED_USER = """mysql -u root -P 3307 -p

CREATE DATABASE online_course
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER 'online_course_user'@'localhost'
  IDENTIFIED BY 'StrongPassword@123';

GRANT ALL PRIVILEGES
  ON online_course.* TO 'online_course_user'@'localhost';

FLUSH PRIVILEGES;
EXIT;
"""

BACKEND_INSTALL_DEV = """cd backend
Copy-Item .env.example .env
npm install
npm run prisma:generate
npm run prisma:bootstrap
npm run start:dev
"""

BACKEND_INSTALL_PROD = """cd backend
Copy-Item .env.example .env
npm install
npm run prisma:generate
npm run prisma:deploy
npm run prisma:seed
npm run build
npm run start:prod
"""

FRONTEND_INSTALL_DEV = """cd frontend
Copy-Item .env.example .env.local
npm install
npm run dev
"""

FRONTEND_INSTALL_PROD = """cd frontend
Copy-Item .env.example .env.local
npm install
npm run build
npm start
"""

BLOCKCHAIN_LOCAL_SETUP = """cd blockchain
Copy-Item .env.example .env
npm install
npm run compile
npm test
"""

BLOCKCHAIN_NODE_RUN = """cd blockchain
npm run node
"""

BLOCKCHAIN_DEPLOY_LOCAL = """cd blockchain
npm run deploy:local
npm run export-abi
"""

VERIFY_COMMANDS = """git --version
node -v
npm -v
python --version
mysql --version
pm2 -v
"""

PM2_RUN = """cd backend
npm install
npm run build

cd ..\\frontend
npm install
npm run build

cd ..
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 status
pm2 logs
pm2 save
"""

TEST_COMMANDS = """cd backend
npm test
npm run test:e2e

cd ..\\frontend
npm run typecheck
npm run e2e:install
npm run e2e

cd ..\\blockchain
npm test
"""

SECTIONS = [
    {
        "title": "1. Mục tiêu tài liệu",
        "blocks": [
            {
                "type": "paragraph",
                "text": (
                    "Tài liệu này hướng dẫn cài đặt dự án Online Course + Blockchain trên máy thật "
                    "theo đúng codebase hiện tại: dùng MySQL, không dùng Docker, có thể bật hoặc tắt "
                    "blockchain tùy nhu cầu."
                ),
            },
            {
                "type": "bullets",
                "items": [
                    "Phạm vi áp dụng: máy Windows 10/11 hoặc máy chủ chạy Node.js + MySQL.",
                    "Mục tiêu sau cùng: mở được giao diện web, gọi được API, bootstrap được dữ liệu demo và đăng nhập bằng tài khoản seed.",
                    "Tài liệu ưu tiên môi trường local/dev trước; phần production với PM2 được tách riêng ở cuối.",
                    "Dự án hiện tại đã chuyển sang MySQL, không còn phụ thuộc Docker hay PostgreSQL.",
                ],
            },
        ],
    },
    {
        "title": "2. Tổng quan kiến trúc source code",
        "blocks": [
            {
                "type": "paragraph",
                "text": (
                    "Repository được chia thành 3 service chính. Khi cài đặt, bạn nên xem mỗi service là một "
                    "khối độc lập: frontend hiển thị giao diện, backend xử lý nghiệp vụ, blockchain lo phần hợp đồng NFT."
                ),
            },
            {"type": "code", "text": PROJECT_TREE},
            {
                "type": "bullets",
                "items": [
                    "`backend/`: NestJS API, Prisma ORM, JWT auth, RBAC, Cloudinary, ZaloPay, certificate logic.",
                    "`frontend/`: Next.js App Router, Tailwind CSS, gọi REST API và hiển thị toàn bộ giao diện.",
                    "`blockchain/`: Hardhat, Solidity, test contract Soulbound NFT, export ABI cho backend/frontend.",
                    "`docs/manual/`: nơi chứa script xuất DOCX/PDF và ảnh chụp hệ thống.",
                ],
            },
        ],
    },
    {
        "title": "3. Yêu cầu trước khi cài đặt",
        "blocks": [
            {
                "type": "bullets",
                "items": [
                    "CPU tối thiểu 4 nhân; RAM tối thiểu 8 GB, khuyến nghị 16 GB nếu chạy thêm Playwright hoặc Hardhat node.",
                    "Dung lượng trống tối thiểu 10 GB để chứa `node_modules`, cache build và MySQL data.",
                    "Node.js 20 LTS trở lên.",
                    "MySQL Server 8.x.",
                    "Git để tải source code.",
                    "Python 3.10+ nếu bạn muốn tự xuất lại PDF/DOCX sau này.",
                    "PM2 là tùy chọn, dùng khi muốn chạy kiểu production thay vì `npm run dev`.",
                ],
            },
            {
                "type": "paragraph",
                "text": "Các cổng mặc định mà dự án đang dùng:",
            },
            {
                "type": "bullets",
                "items": [
                    "Frontend: `3000`",
                    "Backend API: `4000`",
                    "MySQL: ví dụ `3307` trong mẫu cấu hình, nhưng có thể đổi sang `3306` nếu máy bạn dùng mặc định.",
                    "Hardhat local blockchain: `8545` khi bật phần NFT on-chain local.",
                ],
            },
            {
                "type": "paragraph",
                "text": (
                    "Khuyến nghị thực tế: nếu mục tiêu đầu tiên chỉ là mở web và kiểm tra nghiệp vụ core, "
                    "hãy để `BLOCKCHAIN_ENABLED=false` trong lần khởi động đầu tiên. Sau khi backend và frontend "
                    "chạy ổn, mới bật blockchain local."
                ),
            },
        ],
    },
    {
        "title": "4. Cài phần mềm nền",
        "blocks": [
            {
                "type": "steps",
                "items": [
                    "Cài Git. Sau khi cài xong, mở PowerShell mới và chạy lệnh kiểm tra phiên bản.",
                    "Cài Node.js 20 LTS. NPM sẽ được cài kèm theo Node.js.",
                    "Cài MySQL Server 8 và ghi nhớ `host`, `port`, `user`, `password` mà bạn đã cấu hình.",
                    "Nếu muốn xuất lại tài liệu PDF, cài Python 3.10+ và thêm Python vào `PATH`.",
                    "Nếu muốn chạy kiểu production, cài PM2 bằng NPM toàn cục sau khi đã có Node.js.",
                ],
            },
            {"type": "code", "text": VERIFY_COMMANDS},
            {
                "type": "paragraph",
                "text": (
                    "Nếu một trong các lệnh trên báo không tìm thấy chương trình, nghĩa là phần mềm đó chưa được thêm "
                    "vào biến môi trường `PATH`, hoặc bạn chưa mở lại terminal sau khi cài."
                ),
            },
        ],
    },
    {
        "title": "5. Tải source code về máy",
        "blocks": [
            {
                "type": "paragraph",
                "text": (
                    "Nếu bạn đã có thư mục mã nguồn sẵn trên máy thì chỉ cần `cd` vào thư mục đó. "
                    "Nếu chưa có, thực hiện clone từ repository của dự án."
                ),
            },
            {
                "type": "code",
                "text": """git clone <duong-dan-repository> OnlineCourse
cd OnlineCourse
""",
            },
            {
                "type": "bullets",
                "items": [
                    "Tên thư mục đích có thể đổi tùy ý, nhưng nên ngắn gọn để dễ thao tác.",
                    "Sau khi clone xong, kiểm tra chắc chắn rằng bạn nhìn thấy các thư mục `backend`, `frontend`, `blockchain`, `docs` ở thư mục gốc.",
                ],
            },
        ],
    },
    {
        "title": "6. Cấu hình MySQL",
        "blocks": [
            {
                "type": "paragraph",
                "text": (
                    "Dự án hiện dùng MySQL qua Prisma. Bạn cần tạo database `online_course` trước khi chạy "
                    "Prisma. Có 2 cách phổ biến: dùng user `root`, hoặc tạo user riêng cho dự án."
                ),
            },
            {
                "type": "paragraph",
                "text": "Cách nhanh nhất với user `root`:",
            },
            {"type": "code", "text": MYSQL_CREATE_DATABASE},
            {
                "type": "paragraph",
                "text": "Cách sạch hơn cho môi trường production: tạo user riêng chỉ có quyền trên một database.",
            },
            {"type": "code", "text": MYSQL_CREATE_DEDICATED_USER},
            {
                "type": "bullets",
                "items": [
                    "Nếu MySQL trên máy bạn chạy port mặc định `3306`, hãy thay `3307` bằng `3306` ở tất cả file `.env`.",
                    "Nên giữ `utf8mb4` để dữ liệu tiếng Việt, emoji và ký tự mở rộng không bị lỗi mã hóa.",
                    "Nếu dùng MySQL Workbench, bạn có thể tạo database bằng giao diện; kết quả vẫn phải tương đương các câu lệnh SQL bên trên.",
                ],
            },
        ],
    },
    {
        "title": "7. Cấu hình backend/.env",
        "blocks": [
            {
                "type": "paragraph",
                "text": (
                    "Backend là trung tâm của hệ thống nên hãy cấu hình nó trước. File mẫu nằm ở "
                    "`backend/.env.example`. Sao chép file này sang `backend/.env`, rồi sửa lại giá trị cho đúng với máy của bạn."
                ),
            },
            {
                "type": "code",
                "text": """cd backend
Copy-Item .env.example .env
""",
            },
            {"type": "code", "text": BACKEND_ENV_EXAMPLE},
            {
                "type": "bullets",
                "items": [
                    "`DATABASE_URL`: bắt buộc đúng `user`, `password`, `host`, `port`, `database` của MySQL.",
                    "`JWT_ACCESS_SECRET` và `JWT_REFRESH_SECRET`: phải đổi sang chuỗi bí mật riêng trước khi public hệ thống.",
                    "`CLOUDINARY_*`: chỉ bắt buộc nếu bạn cần giảng viên upload video mới.",
                    "`ZALOPAY_*`: chỉ cấu hình ở backend; frontend không gọi gateway trực tiếp.",
                    "`BLOCKCHAIN_ENABLED=false`: nên dùng cho lần chạy đầu tiên nếu bạn chưa mở Hardhat node local.",
                    "`FRONTEND_URL` và `CORS_ORIGIN`: phải khớp với domain/port mà frontend thực sự đang chạy.",
                ],
            },
            {
                "type": "paragraph",
                "text": (
                    "Lưu ý bảo mật: tuyệt đối không commit file `backend/.env` có chứa secret thật lên Git. "
                    "Chỉ commit `backend/.env.example` hoặc file mẫu đã được ẩn bí mật."
                ),
            },
        ],
    },
    {
        "title": "8. Cài backend + Prisma + seed",
        "blocks": [
            {
                "type": "paragraph",
                "text": (
                    "Ở lần cài mới cho môi trường demo/test, bạn có thể dùng `prisma:bootstrap` để tạo schema và seed dữ liệu mẫu. "
                    "Tuy nhiên, lệnh này có `--force-reset`, nghĩa là xóa sạch dữ liệu hiện có trong database rồi tạo lại từ đầu."
                ),
            },
            {"type": "code", "text": BACKEND_INSTALL_DEV},
            {
                "type": "paragraph",
                "text": "Nếu là môi trường production hoặc database đã có dữ liệu thật, không dùng `prisma:bootstrap`. Hãy dùng quy trình an toàn hơn:",
            },
            {"type": "code", "text": BACKEND_INSTALL_PROD},
            {
                "type": "bullets",
                "items": [
                    "`npm run prisma:generate`: sinh Prisma Client theo `schema.prisma` hiện tại.",
                    "`npm run prisma:bootstrap`: chỉ dùng khi bạn chấp nhận reset sạch database.",
                    "`npm run prisma:deploy`: áp dụng schema lên database mà không seed reset bắt buộc.",
                    "`npm run prisma:seed`: seed dữ liệu demo nếu bạn muốn có sẵn tài khoản/mẫu dữ liệu.",
                    "Sau khi `npm run start:dev`, API mặc định chạy ở `http://127.0.0.1:4000/api/v1`.",
                ],
            },
            {
                "type": "paragraph",
                "text": (
                    "Bạn có thể kiểm tra nhanh backend bằng cách mở trình duyệt tới `http://127.0.0.1:4000/api/v1/courses`. "
                    "Nếu backend đang chạy tốt, endpoint này sẽ trả về JSON danh sách khóa học."
                ),
            },
        ],
    },
    {
        "title": "9. Cấu hình frontend/.env.local",
        "blocks": [
            {
                "type": "paragraph",
                "text": (
                    "Frontend cần biết backend nằm ở đâu để gọi API, và cần biết thông tin Cloudinary/blockchain public nếu bạn bật các tính năng này. "
                    "File mẫu hiện có là `frontend/.env.example`."
                ),
            },
            {
                "type": "code",
                "text": """cd frontend
Copy-Item .env.example .env.local
""",
            },
            {"type": "code", "text": FRONTEND_ENV_EXAMPLE},
            {
                "type": "bullets",
                "items": [
                    "`NEXT_PUBLIC_API_BASE_URL` và `NEXT_PUBLIC_API_URL` nên cùng trỏ về backend hiện tại.",
                    "`NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` chỉ cần điền nếu bạn cấu hình upload video Cloudinary.",
                    "`NEXT_PUBLIC_E2E_FAKE_PAYMENTS=true` tiện cho dev/test; nếu public production thì nên bỏ hoặc chuyển `false`.",
                    "`NEXT_PUBLIC_CERTIFICATE_CONTRACT_ADDRESS` chỉ điền sau khi bạn thật sự deploy contract.",
                ],
            },
        ],
    },
    {
        "title": "10. Cài frontend và mở web",
        "blocks": [
            {
                "type": "paragraph",
                "text": "Sau khi backend đã chạy, bạn cài frontend và mở web ở cổng 3000.",
            },
            {"type": "code", "text": FRONTEND_INSTALL_DEV},
            {
                "type": "paragraph",
                "text": "Nếu muốn build production ngay trên máy local, dùng quy trình sau:",
            },
            {"type": "code", "text": FRONTEND_INSTALL_PROD},
            {
                "type": "bullets",
                "items": [
                    "Trang chủ mặc định: `http://127.0.0.1:3000`.",
                    "Trang đăng nhập: `http://127.0.0.1:3000/login`.",
                    "Marketplace khóa học: `http://127.0.0.1:3000/courses`.",
                    "Cổng verify chứng chỉ công khai: `http://127.0.0.1:3000/certificates/verify`.",
                ],
            },
            {
                "type": "paragraph",
                "text": (
                    "Nếu trang web mở lên nhưng không có dữ liệu, hãy kiểm tra lại `NEXT_PUBLIC_API_BASE_URL`, "
                    "trạng thái backend và cấu hình CORS của backend."
                ),
            },
        ],
    },
    {
        "title": "11. Cấu hình blockchain local (tùy chọn)",
        "blocks": [
            {
                "type": "paragraph",
                "text": (
                    "Phần này chỉ cần khi bạn muốn mint/verify chứng chỉ NFT trên chain local thật sự. "
                    "Nếu mục tiêu chỉ là demo luồng học và thanh toán cơ bản, bạn có thể bỏ qua toàn bộ bước này và giữ `BLOCKCHAIN_ENABLED=false`."
                ),
            },
            {"type": "code", "text": BLOCKCHAIN_LOCAL_SETUP},
            {
                "type": "paragraph",
                "text": "Mở terminal thứ nhất để chạy node local của Hardhat:",
            },
            {"type": "code", "text": BLOCKCHAIN_NODE_RUN},
            {
                "type": "paragraph",
                "text": "Mở terminal thứ hai để deploy contract và export ABI:",
            },
            {"type": "code", "text": BLOCKCHAIN_DEPLOY_LOCAL},
            {
                "type": "bullets",
                "items": [
                    "Sau khi deploy, lấy địa chỉ contract từ `blockchain/deployments/localhost.json`.",
                    "Dán địa chỉ đó vào `backend/.env` tại `CERTIFICATE_CONTRACT_ADDRESS`.",
                    "Dán cùng địa chỉ vào `frontend/.env.local` tại `NEXT_PUBLIC_CERTIFICATE_CONTRACT_ADDRESS` nếu muốn verify trực tiếp ở frontend.",
                    "Lấy private key của `account[0]` từ terminal `npm run node` và điền vào `backend/.env` tại `BLOCKCHAIN_PRIVATE_KEY`.",
                    "Sau khi đã điền đủ, đổi `BLOCKCHAIN_ENABLED=true` rồi khởi động lại backend/frontend.",
                ],
            },
        ],
    },
    {
        "title": "12. Chạy production bằng PM2",
        "blocks": [
            {
                "type": "paragraph",
                "text": (
                    "Repository đã có sẵn file `ecosystem.config.cjs` với 2 app: `online-course-api` và `online-course-web`. "
                    "Điều kiện tiên quyết là backend phải build ra `dist/`, và frontend phải build xong bằng `next build`."
                ),
            },
            {"type": "code", "text": PM2_RUN},
            {
                "type": "bullets",
                "items": [
                    "`pm2 status`: xem tiến trình đang chạy.",
                    "`pm2 logs`: xem log lỗi hoặc log runtime.",
                    "`pm2 restart online-course-api`: restart riêng backend.",
                    "`pm2 restart online-course-web`: restart riêng frontend.",
                    "`pm2 save`: lưu trạng thái PM2 hiện tại.",
                ],
            },
            {
                "type": "paragraph",
                "text": (
                    "Nếu đây là server public thật, bạn nên đặt thêm Nginx hoặc Caddy ở phía trước để cấp SSL, "
                    "proxy về port 3000/4000 và quản lý domain chính thức."
                ),
            },
        ],
    },
    {
        "title": "13. Kiểm tra sau cài đặt",
        "blocks": [
            {
                "type": "steps",
                "items": [
                    "Mở `http://127.0.0.1:3000` và xác nhận landing page hiển thị bình thường.",
                    "Mở `http://127.0.0.1:3000/courses` và xác nhận đã thấy danh sách khóa học seed.",
                    "Mở `http://127.0.0.1:4000/api/v1/courses` và xác nhận API trả JSON.",
                    "Đăng nhập bằng tài khoản demo học viên để kiểm tra dashboard và danh sách khóa học của tôi.",
                    "Đăng nhập bằng tài khoản giảng viên để kiểm tra khu vực quản lý khóa học.",
                    "Đăng nhập bằng tài khoản quản trị để kiểm tra overview, users, moderation, pricing.",
                    "Nếu bật blockchain, kiểm tra thêm luồng verify chứng chỉ hoặc mint NFT.",
                ],
            },
        ],
    },
    {
        "title": "14. Tài khoản demo sau khi seed",
        "blocks": [
            {
                "type": "paragraph",
                "text": "Seed hiện tại của dự án tạo sẵn các tài khoản mẫu. Mật khẩu chung là `Password@123`.",
            },
            {
                "type": "bullets",
                "items": [
                    "`admin@onlinecourse.local` - Quản trị viên nền tảng",
                    "`teacher@onlinecourse.local` - Giảng viên Nguyễn Minh Khoa",
                    "`teacher2@onlinecourse.local` - Giảng viên Trần Bảo Châu",
                    "`learner@onlinecourse.local` - Học viên mới, phù hợp test luồng enroll mới",
                    "`learner.active@onlinecourse.local` - Học viên đã có dữ liệu đang học/chứng chỉ",
                    "`learner.completed@onlinecourse.local` - Học viên đã hoàn thành khóa trả phí",
                    "`learner.pro@onlinecourse.local` - Học viên dùng kịch bản gói chứng chỉ PRO",
                ],
            },
            {
                "type": "paragraph",
                "text": (
                    "Một số mã chứng chỉ seed sẵn để test verify: `CERT-NFT-STANDARD-001`, "
                    "`CERT-NFT-PRO-001`, `CERT-NFT-EMPLOYER-001`."
                ),
            },
        ],
    },
    {
        "title": "15. Kiểm thử nhanh",
        "blocks": [
            {
                "type": "paragraph",
                "text": (
                    "Sau khi cài xong, bạn nên chạy ít nhất một vòng test cơ bản để phát hiện lỗi môi trường. "
                    "Lưu ý: một số test E2E yêu cầu MySQL đang chạy, seed demo đã có sẵn và backend/frontend sẵn sàng."
                ),
            },
            {"type": "code", "text": TEST_COMMANDS},
            {
                "type": "bullets",
                "items": [
                    "`backend npm test`: unit test backend.",
                    "`backend npm run test:e2e`: e2e backend.",
                    "`frontend npm run typecheck`: kiểm tra lỗi kiểu TypeScript.",
                    "`frontend npm run e2e`: test giao diện/chức năng bằng Playwright.",
                    "`blockchain npm test`: unit test contract soulbound NFT.",
                ],
            },
            {
                "type": "paragraph",
                "text": (
                    "Nếu bạn chưa chạy local blockchain, có thể đặt `BLOCKCHAIN_ENABLED=false` để tránh một phần test phụ thuộc RPC `8545`."
                ),
            },
        ],
    },
    {
        "title": "16. Lỗi thường gặp và cách xử lý",
        "blocks": [
            {
                "type": "bullets",
                "items": [
                    "Lỗi `P1001` hoặc không kết nối được database: kiểm tra lại `DATABASE_URL`, user/password, port MySQL, và chắc chắn MySQL service đang chạy.",
                    "Lỗi `EADDRINUSE` ở port `3000` hoặc `4000`: có tiến trình khác đang chiếm cổng; đổi port hoặc tắt tiến trình cũ.",
                    "Frontend mở được nhưng gọi API lỗi CORS: kiểm tra `CORS_ORIGIN` trong `backend/.env` có chứa đúng URL frontend hay chưa.",
                    "Upload video thất bại: kiểm tra `CLOUDINARY_CLOUD_NAME`, `API_KEY`, `API_SECRET` và quyền signed upload ở backend.",
                    "Thanh toán ZaloPay không quay về đúng trang: kiểm tra `ZALOPAY_REDIRECT_URL` và `FRONTEND_URL` phải khớp với domain/port thật.",
                    "Lỗi blockchain `ECONNREFUSED 127.0.0.1:8545`: bạn đã bật `BLOCKCHAIN_ENABLED=true` nhưng chưa chạy Hardhat node.",
                    "Lệnh `npm run prisma:bootstrap` làm mất dữ liệu: đây là hành vi bình thường vì script dùng `prisma db push --force-reset`; chỉ dùng trên môi trường chấp nhận reset.",
                    "Playwright chưa chạy được: cài browser bằng `npm run e2e:install` trong `frontend`.",
                ],
            },
        ],
    },
    {
        "title": "17. Checklist hoàn tất",
        "blocks": [
            {
                "type": "bullets",
                "items": [
                    "Đã cài Git, Node.js, MySQL, và có thể là Python/PM2 nếu cần.",
                    "Đã clone source code và nhìn thấy đủ `backend`, `frontend`, `blockchain`, `docs`.",
                    "Đã tạo database MySQL `online_course`.",
                    "Đã tạo `backend/.env` và `frontend/.env.local` từ file mẫu.",
                    "Backend đã `npm install`, `prisma:generate`, `prisma:bootstrap` hoặc `prisma:deploy` thành công.",
                    "Frontend đã `npm install` và mở được ở `http://127.0.0.1:3000`.",
                    "Đã đăng nhập được bằng tài khoản demo sau seed.",
                    "Nếu cần NFT on-chain, đã deploy contract local và điền lại biến blockchain.",
                    "Nếu cần production, đã `build` và chạy được bằng PM2.",
                    "Đã thay toàn bộ secret demo trước khi public ra môi trường thật.",
                ],
            },
            {
                "type": "paragraph",
                "text": (
                    "Sau khi hoàn tất checklist này, máy của bạn đã ở trạng thái đủ để demo đồ án, kiểm thử thủ công, "
                    "và tiếp tục triển khai hoặc bàn giao cho người khác."
                ),
            },
        ],
    },
]


def apply_font(run, name: str, size_pt: float, bold: bool = False, color: RGBColor | None = None):
    run.font.name = name
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run._element.rPr.rFonts.set(qn("w:ascii"), name)
    run._element.rPr.rFonts.set(qn("w:hAnsi"), name)
    if color:
        run.font.color.rgb = color


def set_paragraph_shading(paragraph, fill: str):
    p_pr = paragraph._p.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    p_pr.append(shd)


def style_document(doc: Document):
    normal = doc.styles["Normal"]
    normal.font.name = "Arial"
    normal.font.size = Pt(10.5)
    normal._element.rPr.rFonts.set(qn("w:ascii"), "Arial")
    normal._element.rPr.rFonts.set(qn("w:hAnsi"), "Arial")
    for style_name, size in [("Heading 1", 18), ("Heading 2", 14), ("Heading 3", 12)]:
        style = doc.styles[style_name]
        style.font.name = "Arial"
        style.font.size = Pt(size)
        style.font.bold = True
        style._element.rPr.rFonts.set(qn("w:ascii"), "Arial")
        style._element.rPr.rFonts.set(qn("w:hAnsi"), "Arial")


def add_title_block(doc: Document):
    title = doc.add_paragraph()
    title.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    run = title.add_run("HƯỚNG DẪN CÀI ĐẶT CHI TIẾT\nONLINE COURSE + BLOCKCHAIN")
    apply_font(run, "Arial", 19, bold=True, color=RGBColor(15, 23, 42))

    sub = doc.add_paragraph()
    sub.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    apply_font(
        sub.add_run("MySQL · Next.js · NestJS · Prisma · Hardhat · PM2"),
        "Arial",
        11,
        color=RGBColor(71, 85, 105),
    )

    meta = doc.add_paragraph()
    meta.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    apply_font(
        meta.add_run(
            "Áp dụng cho codebase hiện tại (không Docker, không PostgreSQL) · "
            f"Cập nhật: {datetime.now().strftime('%d/%m/%Y %H:%M')}"
        ),
        "Arial",
        10,
        color=RGBColor(100, 116, 139),
    )

    note = doc.add_paragraph()
    note.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    apply_font(
        note.add_run("Tài liệu ưu tiên môi trường Windows/PowerShell và có ghi chú production bằng PM2."),
        "Arial",
        10,
        color=RGBColor(100, 116, 139),
    )


def add_paragraph(doc: Document, text: str):
    p = doc.add_paragraph(text)
    p.paragraph_format.space_after = Pt(5)


def add_bullets(doc: Document, items: list[str]):
    for item in items:
        p = doc.add_paragraph(item, style="List Bullet")
        p.paragraph_format.space_after = Pt(2)


def add_steps(doc: Document, items: list[str]):
    for index, item in enumerate(items, start=1):
        p = doc.add_paragraph(f"{index}. {item}")
        p.paragraph_format.left_indent = Inches(0.15)
        p.paragraph_format.space_after = Pt(2)


def add_code_block(doc: Document, text: str):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Inches(0.2)
    p.paragraph_format.right_indent = Inches(0.2)
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(8)
    set_paragraph_shading(p, "F8FAFC")
    run = p.add_run(text.rstrip() + "\n")
    apply_font(run, "Courier New", 9.2, color=RGBColor(30, 41, 59))


def build_docx() -> Path:
    doc = Document()
    style_document(doc)
    add_title_block(doc)

    doc.add_heading("Mục lục", level=1)
    add_bullets(doc, TOC_ENTRIES)

    for section in SECTIONS:
        doc.add_heading(section["title"], level=1)
        for block in section["blocks"]:
            block_type = block["type"]
            if block_type == "paragraph":
                add_paragraph(doc, block["text"])
            elif block_type == "bullets":
                add_bullets(doc, block["items"])
            elif block_type == "steps":
                add_steps(doc, block["items"])
            elif block_type == "code":
                add_code_block(doc, block["text"])

    doc.add_heading("Kết luận", level=1)
    add_paragraph(
        doc,
        "Tài liệu này được tạo tự động từ script trong repository để bạn có thể tái sinh lại bất kỳ lúc nào "
        "mà không phải soạn tay. Hãy giữ file `.env` thật cẩn thận và đổi toàn bộ secret demo trước khi public hệ thống.",
    )

    MANUAL_DIR.mkdir(parents=True, exist_ok=True)
    doc.save(DOCX_PATH)
    return DOCX_PATH


def register_pdf_fonts() -> tuple[str, str, str]:
    regular = Path("C:/Windows/Fonts/arial.ttf")
    bold = Path("C:/Windows/Fonts/arialbd.ttf")
    if regular.exists() and bold.exists():
        pdfmetrics.registerFont(TTFont("ArialVi", str(regular)))
        pdfmetrics.registerFont(TTFont("ArialViBold", str(bold)))
        return "ArialVi", "ArialViBold", "Courier"
    return "Helvetica", "Helvetica-Bold", "Courier"


def split_lines(text: str, font_name: str, font_size: float, max_width: float) -> list[str]:
    words = text.split()
    if not words:
        return [""]
    lines: list[str] = []
    current = words[0]
    for word in words[1:]:
        candidate = f"{current} {word}"
        if pdfmetrics.stringWidth(candidate, font_name, font_size) <= max_width:
            current = candidate
        else:
            lines.append(current)
            current = word
    lines.append(current)
    return lines


def split_code_lines(text: str, font_name: str, font_size: float, max_width: float) -> list[str]:
    wrapped: list[str] = []
    for raw_line in text.rstrip().splitlines():
        line = raw_line.expandtabs(2)
        if not line:
            wrapped.append("")
            continue
        current = ""
        for char in line:
            candidate = current + char
            if pdfmetrics.stringWidth(candidate, font_name, font_size) <= max_width:
                current = candidate
            else:
                wrapped.append(current)
                current = char
        wrapped.append(current)
    return wrapped or [""]


def build_pdf() -> Path:
    font_regular, font_bold, font_mono = register_pdf_fonts()
    page_w, page_h = A4
    margin_x = 42
    top = page_h - 42
    bottom = 42
    content_width = page_w - 2 * margin_x

    c = canvas.Canvas(str(PDF_PATH), pagesize=A4)
    y = top

    def draw_footer():
        c.setFont(font_regular, 8)
        c.setFillColor(HexColor("#94a3b8"))
        c.drawString(margin_x, 24, "Online Course + Blockchain — Hướng dẫn cài đặt")
        c.drawRightString(page_w - margin_x, 24, f"Trang {c.getPageNumber()}")

    def new_page():
        nonlocal y
        draw_footer()
        c.showPage()
        y = top

    def ensure_space(height: float):
        nonlocal y
        if y - height < bottom:
            new_page()

    def draw_heading(text: str, size: float = 14, gap: float = 10):
        nonlocal y
        lines = split_lines(text, font_bold, size, content_width)
        need = len(lines) * size * 1.25 + gap + 8
        ensure_space(need)
        y -= 6
        c.setFont(font_bold, size)
        c.setFillColor(HexColor("#0f172a"))
        for line in lines:
            c.drawString(margin_x, y, line)
            y -= size * 1.25
        y -= gap

    def draw_paragraph(text: str, size: float = 10.5, gap: float = 8, color: str = "#334155"):
        nonlocal y
        lines = split_lines(text, font_regular, size, content_width)
        leading = size * 1.45
        ensure_space(len(lines) * leading + gap)
        c.setFont(font_regular, size)
        c.setFillColor(HexColor(color))
        for line in lines:
            c.drawString(margin_x, y, line)
            y -= leading
        y -= gap

    def draw_bullet(text: str):
        nonlocal y
        size = 10.2
        leading = size * 1.4
        lines = split_lines(text, font_regular, size, content_width - 16)
        ensure_space(len(lines) * leading + 3)
        c.setFont(font_bold, size)
        c.setFillColor(HexColor("#0f172a"))
        c.drawString(margin_x, y, "•")
        c.setFont(font_regular, size)
        c.setFillColor(HexColor("#334155"))
        line_y = y
        for line in lines:
            c.drawString(margin_x + 16, line_y, line)
            line_y -= leading
        y = line_y - 2

    def draw_step(index: int, text: str):
        nonlocal y
        size = 10.2
        leading = size * 1.4
        prefix = f"{index}."
        prefix_width = pdfmetrics.stringWidth(prefix, font_bold, size)
        lines = split_lines(text, font_regular, size, content_width - prefix_width - 18)
        ensure_space(len(lines) * leading + 3)
        c.setFont(font_bold, size)
        c.setFillColor(HexColor("#0f172a"))
        c.drawString(margin_x, y, prefix)
        c.setFont(font_regular, size)
        c.setFillColor(HexColor("#334155"))
        line_y = y
        for line in lines:
            c.drawString(margin_x + prefix_width + 10, line_y, line)
            line_y -= leading
        y = line_y - 2

    def draw_code(text: str):
        nonlocal y
        size = 8.7
        leading = size * 1.5
        inner_width = content_width - 20
        lines = split_code_lines(text, font_mono, size, inner_width)
        box_height = len(lines) * leading + 16
        ensure_space(box_height + 10)
        top_y = y
        c.setFillColor(HexColor("#f8fafc"))
        c.setStrokeColor(HexColor("#e2e8f0"))
        c.rect(margin_x, y - box_height + 4, content_width, box_height, fill=1, stroke=1)
        c.setFont(font_mono, size)
        c.setFillColor(HexColor("#1e293b"))
        line_y = top_y - 10
        for line in lines:
            c.drawString(margin_x + 10, line_y, line)
            line_y -= leading
        y = y - box_height - 6

    c.setFont(font_bold, 20)
    c.setFillColor(HexColor("#0f172a"))
    c.drawString(margin_x, y, "HƯỚNG DẪN CÀI ĐẶT CHI TIẾT")
    y -= 28
    c.setFont(font_bold, 16)
    c.drawString(margin_x, y, "ONLINE COURSE + BLOCKCHAIN")
    y -= 36
    draw_paragraph(
        "Tài liệu hướng dẫn cài đặt dự án trên máy thật theo cấu trúc hiện tại: Next.js, NestJS, Prisma, MySQL, Hardhat và PM2.",
        size=11,
    )
    draw_paragraph(
        "Áp dụng cho codebase không Docker, không PostgreSQL. Có thể bật blockchain local sau khi frontend/backend đã chạy ổn.",
        size=10,
        color="#64748b",
    )
    draw_paragraph(f"Cập nhật: {datetime.now().strftime('%d/%m/%Y %H:%M')}", size=10, color="#64748b")
    new_page()

    draw_heading("Mục lục", size=15)
    for entry in TOC_ENTRIES:
        draw_bullet(entry)
    new_page()

    for section in SECTIONS:
        draw_heading(section["title"])
        for block in section["blocks"]:
            block_type = block["type"]
            if block_type == "paragraph":
                draw_paragraph(block["text"])
            elif block_type == "bullets":
                for item in block["items"]:
                    draw_bullet(item)
            elif block_type == "steps":
                for idx, item in enumerate(block["items"], start=1):
                    draw_step(idx, item)
            elif block_type == "code":
                draw_code(block["text"])

    draw_heading("Kết luận")
    draw_paragraph(
        "Bạn có thể chạy lại script này bất kỳ lúc nào để xuất lại DOCX/PDF hướng dẫn cài đặt. "
        "Trước khi public hệ thống, hãy thay toàn bộ secret demo, rà soát quyền truy cập và kiểm tra lại cấu hình ZaloPay, Cloudinary, blockchain."
    )

    draw_footer()
    c.save()
    return PDF_PATH


if __name__ == "__main__":
    MANUAL_DIR.mkdir(parents=True, exist_ok=True)
    print("DOCX:", build_docx())
    print("PDF:", build_pdf())
