"""
Tạo tài liệu hướng dẫn tổng quan (DOCX + PDF) từ ảnh chụp desktop Playwright.
Chạy: python docs/manual/generate_guide_vi.py
"""
from __future__ import annotations

from datetime import datetime
from pathlib import Path

from PIL import Image
from docx import Document
from docx.enum.text import WD_PARAGRAPH_ALIGNMENT
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[2]
MANUAL_DIR = ROOT / "docs" / "manual"
SCREENSHOT_DIR = MANUAL_DIR / "screenshots"
DOCX_PATH = MANUAL_DIR / "huong-dan-he-thong-online-course-blockchain-vi.docx"
PDF_PATH = MANUAL_DIR / "huong-dan-tong-quan-he-thong-online-course-vi.pdf"

PUBLIC_AUTH_SHOTS = [
    ("01-guest-home.png", "Trang chủ — giới thiệu sàn khóa học và chứng chỉ NFT."),
    ("02-guest-marketplace.png", "Sàn khóa học — tìm kiếm và duyệt catalog đã xuất bản."),
    ("03-guest-course-detail-free.png", "Chi tiết khóa miễn phí (Nhập môn Blockchain)."),
    ("04-guest-course-detail-paid.png", "Chi tiết khóa trả phí (Bảo mật Smart Contract)."),
    ("05-guest-verify-entry.png", "Cổng xác minh chứng chỉ (nhập mã hoặc hash)."),
    ("06-guest-verify-result-standard.png", "Kết quả xác minh chứng chỉ gói Tiêu chuẩn."),
    ("07-guest-verify-result-employer.png", "Kết quả xác minh gói Nhà tuyển dụng (có bằng chứng employer)."),
    ("08-auth-login.png", "Đăng nhập tài khoản."),
    ("09-auth-register.png", "Đăng ký học viên mới."),
    ("10-payment-zalopay-return.png", "Kết quả callback thanh toán ZaloPay."),
]

LEARNER_SHOTS = [
    ("11-learner-dashboard.png", "Bảng điều khiển — tổng quan khóa học và chứng chỉ."),
    ("12-learner-my-courses.png", "Khóa học của tôi — lọc đang học / hoàn thành."),
    ("13-learner-learn.png", "Trang học: video, sidebar bài học, bài kiểm tra, mua chứng chỉ NFT."),
    ("14-learner-test.png", "Làm bài kiểm tra trắc nghiệm."),
    ("15-learner-my-certificates.png", "Danh sách chứng chỉ NFT đã cấp."),
    ("16-learner-notifications.png", "Trung tâm thông báo."),
    ("17-learner-wishlist.png", "Danh sách yêu thích."),
    ("18-learner-profile.png", "Hồ sơ cá nhân."),
]

TEACHER_SHOTS = [
    ("21-teacher-courses.png", "Danh sách khóa học do giảng viên sở hữu."),
    ("22-teacher-new-course.png", "Tạo khóa học mới."),
    ("23-teacher-edit-course.png", "Chỉnh sửa khóa học, quản lý bài học và upload video."),
    ("24-teacher-tests.png", "Quản lý bài kiểm tra (CRUD câu hỏi)."),
    ("25-teacher-analytics.png", "Phân tích doanh thu và hiệu suất."),
]

ADMIN_SHOTS = [
    ("31-admin-overview.png", "Tổng quan KPI: users, courses, enrollments, certificates, payments."),
    ("32-admin-users.png", "Quản lý người dùng — tìm kiếm, đổi role, kích hoạt."),
    ("33-admin-courses-all.png", "Kiểm duyệt khóa học — tất cả trạng thái."),
    ("34-admin-courses-draft.png", "Lọc khóa bản nháp (DRAFT) chờ duyệt."),
    ("35-admin-pricing.png", "CRUD gói giá chứng chỉ NFT."),
]

ROLE_SECTIONS = [
    {
        "code": "5",
        "title": "5. Màn hình Guest & xác thực",
        "intro": "Khách chưa đăng nhập có thể duyệt sàn khóa học, xem chi tiết, xác minh chứng chỉ công khai và truy cập form đăng nhập/đăng ký.",
        "shots": PUBLIC_AUTH_SHOTS,
    },
    {
        "code": "6",
        "title": "6. Màn hình Learner (Học viên)",
        "intro": "Học viên học bài, làm test, theo dõi tiến độ, mua chứng chỉ NFT, nhận thông báo và quản lý wishlist.",
        "shots": LEARNER_SHOTS,
    },
    {
        "code": "7",
        "title": "7. Màn hình Teacher (Giảng viên)",
        "intro": "Giảng viên tạo khóa học, upload video Cloudinary, tạo bài kiểm tra và xem analytics doanh thu.",
        "shots": TEACHER_SHOTS,
    },
    {
        "code": "8",
        "title": "8. Màn hình Admin (Quản trị)",
        "intro": "Quản trị viên giám sát KPI, quản lý user/role, kiểm duyệt publish khóa học và cấu hình giá chứng chỉ.",
        "shots": ADMIN_SHOTS,
    },
]

TOC_ENTRIES = [
    "0. Cài đặt môi trường & chạy dự án",
    "1. Giới thiệu dự án",
    "2. Kiến trúc & công nghệ",
    "3. Vai trò & phân quyền (RBAC)",
    "4. Luồng nghiệp vụ chính",
    "5. Màn hình Guest & xác thực",
    "6. Màn hình Learner (Học viên)",
    "7. Màn hình Teacher (Giảng viên)",
    "8. Màn hình Admin (Quản trị)",
    "9. Tài khoản demo (seed)",
    "10. API thanh toán & kiểm thử",
    "11. Tạo lại tài liệu PDF/DOCX",
    "12. Kết luận",
]

INTRO_SECTIONS = [
    (
        "0. Cài đặt môi trường & chạy dự án",
        [
            "Yêu cầu: Node.js 20+, MySQL 8 (ví dụ port 3307), Python 3.10+ (tạo PDF), Git.",
            "Sao chép backend/.env.example → backend/.env; điền DATABASE_URL, JWT secrets, Cloudinary (tùy chọn), ZaloPay.",
            "ZaloPay chỉ cấu hình ở backend; frontend gọi API backend để tạo link thanh toán.",
            "Bước 1 — Database: cd backend && npm install && npm run prisma:bootstrap (push schema + seed demo).",
            "Bước 2 — Backend: npm run start:dev (API http://127.0.0.1:4000/api/v1).",
            "Bước 3 — Frontend: cd frontend && npm install && cp .env.local.example .env.local (nếu có); npm run dev (http://127.0.0.1:3000).",
            "Blockchain (tùy chọn): Hardhat local + BLOCKCHAIN_ENABLED=true; E2E thường đặt BLOCKCHAIN_ENABLED=false.",
        ],
    ),
    (
        "1. Giới thiệu dự án",
        [
            "Hệ thống Online Course kết hợp chứng chỉ NFT trên blockchain — mô hình hybrid: học viên có thể học miễn phí hoặc trả phí khóa học, sau đó mua riêng gói chứng chỉ NFT để xác minh công khai.",
            "Mục tiêu: LMS đầy đủ (khóa học, bài học video, bài test, enrollment, thanh toán ZaloPay) + chứng chỉ chống giả mạo (hash on-chain, verify công khai, gói employer proof).",
            "Repository: frontend (Next.js 14), backend (NestJS + Prisma + MySQL), blockchain (Hardhat/Solidity).",
        ],
    ),
    (
        "2. Kiến trúc & công nghệ",
        [
            "Frontend: Next.js App Router, TypeScript, Tailwind, Axios, Zustand auth store.",
            "Backend: NestJS REST API /api/v1, JWT access + refresh, RBAC (LEARNER, TEACHER, ADMIN).",
            "Database: MySQL qua Prisma ORM — seed demo đầy đủ khóa học, video, payment, certificate.",
            "Media: Cloudinary sign-upload cho video bài giảng.",
            "Blockchain: mint/verify Soulbound NFT certificate (có thể tắt BLOCKCHAIN_ENABLED=false khi dev/E2E).",
            "Thanh toán: tích hợp ZaloPay trên NestJS (tao order URL, verify return/callback MAC); simulate pay cho E2E.",
        ],
    ),
    (
        "3. Vai trò & phân quyền (RBAC)",
        [
            "Guest: xem catalog PUBLISHED, chi tiết khóa, verify chứng chỉ — không enroll/review.",
            "Learner: enroll, học, test, mua chứng chỉ, review, wishlist, notifications.",
            "Teacher: CRUD khóa/bài/test của mình, upload video, analytics — không vào /admin.",
            "Admin: toàn quyền quản trị + có thể vào zone teacher; moderation course status.",
        ],
    ),
    (
        "4. Luồng nghiệp vụ chính",
        [
            "Đăng ký → đăng nhập → ghi danh khóa (free hoặc ZaloPay/fake pay) → học bài → làm test → tiến độ 100% → chọn tier chứng chỉ → thanh toán → cấp NFT + PDF.",
            "Giảng viên: tạo khóa DRAFT → bổ sung lesson + video → tạo test → publish → theo dõi doanh thu.",
            "Admin: duyệt khóa DRAFT→PUBLISHED, quản lý user, chỉnh giá 3 tier chứng chỉ.",
            "Xác minh công khai: tra cứu theo certificateCode hoặc hash SHA-256 trên UI / API.",
        ],
    ),
    (
        "9. Tài khoản demo (seed)",
        [
            "Mật khẩu chung: Password@123",
            "admin@onlinecourse.local — ADMIN",
            "teacher@onlinecourse.local / teacher2@onlinecourse.local — TEACHER",
            "learner@onlinecourse.local — LEARNER (fresh, chưa enroll)",
            "learner.active@onlinecourse.local — đã hoàn thành free + cert STANDARD",
            "learner.completed@onlinecourse.local — khóa trả phí + cert EMPLOYER_VERIFY",
            "learner.pro@onlinecourse.local — khóa DeFi + cert PRO",
            "Mã chứng chỉ mẫu: CERT-NFT-STANDARD-001, CERT-NFT-PRO-001, CERT-NFT-EMPLOYER-001",
        ],
    ),
    (
        "10. API thanh toán & kiểm thử",
        [
            "POST /payments/orders — tạo đơn mua khóa; POST /certificates/orders — đơn chứng chỉ NFT.",
            "POST /payments/:id/zalopay-url — backend tạo URL thanh toán ZaloPay.",
            "GET /payments/zalopay/return — frontend /payments/zalopay-return gọi API này để xác thực kết quả redirect.",
            "POST /payments/zalopay/callback — endpoint public cho callback server-to-server từ ZaloPay.",
            "POST /payments/:id/pay — simulate thanh toán (E2E khi NEXT_PUBLIC_E2E_FAKE_PAYMENTS=true).",
            "E2E đầy đủ: cd frontend && npm run e2e (130+ test, cần MySQL + bootstrap).",
        ],
    ),
    (
        "11. Tạo lại tài liệu PDF/DOCX",
        [
            "Chụp 28 màn hình desktop (1440×900): cd frontend && npm run e2e:docs (bootstrap + build + chụp + PDF).",
            "Hoặc từng bước: npm --prefix ../backend run prisma:bootstrap → npm run e2e:docs:build → set CAPTURE_DOCS=true && npm run e2e:docs:desktop → npm run e2e:docs:pdf.",
            "Python: pip install reportlab python-docx Pillow (xem docs/manual/requirements.txt).",
            "Ảnh lưu tại docs/manual/screenshots/; PDF: huong-dan-tong-quan-he-thong-online-course-vi.pdf.",
        ],
    ),
]


def apply_font(run, name: str, size_pt: float, bold: bool = False, color: RGBColor | None = None):
    run.font.name = name
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run._element.rPr.rFonts.set(qn("w:ascii"), name)
    run._element.rPr.rFonts.set(qn("w:hAnsi"), name)
    if color:
        run.font.color.rgb = color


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
    run = title.add_run("HƯỚNG DẪN TỔNG QUAN HỆ THỐNG\nONLINE COURSE + CHỨNG CHỈ NFT")
    apply_font(run, "Arial", 19, bold=True, color=RGBColor(15, 23, 42))
    sub = doc.add_paragraph()
    sub.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    apply_font(
        sub.add_run("Đặc tả chức năng · Màn hình theo vai trò · Ảnh chụp Desktop 1440×900"),
        "Arial",
        11,
        color=RGBColor(71, 85, 105),
    )
    meta = doc.add_paragraph()
    meta.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    apply_font(
        meta.add_run(f"Phiên bản tài liệu: {datetime.now().strftime('%d/%m/%Y %H:%M')}"),
        "Arial",
        10,
        color=RGBColor(100, 116, 139),
    )
    doc.add_paragraph("")


def add_bullets(doc: Document, items: list[str]):
    for item in items:
        doc.add_paragraph(item, style="List Bullet")


def add_screenshot_docx(doc: Document, file_name: str, caption: str, figure_index: str):
    image_path = SCREENSHOT_DIR / file_name
    if not image_path.exists():
        p = doc.add_paragraph(f"[Thiếu ảnh: {file_name}]")
        if p.runs:
            apply_font(p.runs[0], "Arial", 10, color=RGBColor(220, 38, 38))
        return
    para = doc.add_paragraph()
    para.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    para.add_run().add_picture(str(image_path), width=Inches(6.3))
    cap = doc.add_paragraph(f"Hình {figure_index}: {caption}")
    cap.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    if cap.runs:
        apply_font(cap.runs[0], "Arial", 9.5, color=RGBColor(71, 85, 105))
    doc.add_paragraph("")


def build_docx() -> Path:
    doc = Document()
    style_document(doc)
    add_title_block(doc)

    doc.add_heading("Mục lục", level=1)
    for entry in TOC_ENTRIES:
        doc.add_paragraph(entry, style="List Bullet")

    for heading, bullets in INTRO_SECTIONS:
        doc.add_heading(heading, level=1)
        add_bullets(doc, bullets)

    for section in ROLE_SECTIONS:
        doc.add_heading(section["title"], level=1)
        doc.add_paragraph(section["intro"])
        for idx, (file_name, caption) in enumerate(section["shots"], start=1):
            add_screenshot_docx(doc, file_name, caption, f"{section['code']}.{idx}")

    doc.add_heading("12. Kết luận", level=1)
    doc.add_paragraph(
        "Tài liệu này mô tả toàn bộ phạm vi sản phẩm và minh họa giao diện desktop cho từng vai trò. "
        "Dùng kèm README, docs/architecture và bộ test Playwright khi nghiệm thu hoặc bảo vệ đồ án. "
        f"Phiên bản sinh tự động: {datetime.now().strftime('%d/%m/%Y %H:%M')}."
    )
    MANUAL_DIR.mkdir(parents=True, exist_ok=True)
    doc.save(DOCX_PATH)
    return DOCX_PATH


def register_pdf_fonts() -> tuple[str, str]:
    regular = Path("C:/Windows/Fonts/arial.ttf")
    bold = Path("C:/Windows/Fonts/arialbd.ttf")
    if regular.exists() and bold.exists():
        pdfmetrics.registerFont(TTFont("ArialVi", str(regular)))
        pdfmetrics.registerFont(TTFont("ArialViBold", str(bold)))
        return "ArialVi", "ArialViBold"
    return "Helvetica", "Helvetica-Bold"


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


def build_pdf() -> Path:
    font_regular, font_bold = register_pdf_fonts()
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
        c.drawString(margin_x, 24, "Online Course + Chứng chỉ NFT — Hướng dẫn tổng quan")
        c.drawRightString(page_w - margin_x, 24, f"Trang {c.getPageNumber()}")

    def new_page():
        nonlocal y
        draw_footer()
        c.showPage()
        y = top

    def ensure_space(h: float):
        nonlocal y
        if y - h < bottom:
            new_page()

    def draw_heading(text: str, size: float = 14, gap: float = 10):
        nonlocal y
        ensure_space(size + gap + 8)
        y -= 6
        c.setFont(font_bold, size)
        c.setFillColor(HexColor("#0f172a"))
        for line in split_lines(text, font_bold, size, content_width):
            c.drawString(margin_x, y, line)
            y -= size * 1.25
        y -= gap

    def draw_para(text: str, size: float = 10.5, gap: float = 8, color: str = "#334155"):
        nonlocal y
        leading = size * 1.45
        lines = split_lines(text, font_regular, size, content_width)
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
        lines = split_lines(text, font_regular, size, content_width - 14)
        ensure_space(len(lines) * leading + 2)
        c.setFont(font_bold, size)
        c.drawString(margin_x, y, "•")
        c.setFont(font_regular, size)
        ty = y
        for line in lines:
            c.drawString(margin_x + 14, ty, line)
            ty -= leading
        y = ty - 2

    def draw_shot(file_name: str, caption: str, fig: str):
        nonlocal y
        path = SCREENSHOT_DIR / file_name
        if not path.exists():
            draw_para(f"[Thiếu ảnh: {file_name}]", size=10, color="#dc2626")
            return
        with Image.open(path) as img:
            sw, sh = img.size
        max_w = content_width
        max_h = page_h - 200
        scale = min(max_w / sw, max_h / sh, 1.0)
        dw, dh = sw * scale, sh * scale
        cap_lines = split_lines(f"Hình {fig}: {caption}", font_regular, 9.2, content_width)
        ensure_space(dh + len(cap_lines) * 12 + 20)
        ix = margin_x + (content_width - dw) / 2
        iy = y - dh
        c.drawImage(str(path), ix, iy, width=dw, height=dh, preserveAspectRatio=True, mask="auto")
        y = iy - 10
        c.setFont(font_regular, 9.2)
        c.setFillColor(HexColor("#475569"))
        for line in cap_lines:
            lw = pdfmetrics.stringWidth(line, font_regular, 9.2)
            c.drawString(margin_x + (content_width - lw) / 2, y, line)
            y -= 12
        y -= 6

    # Cover
    c.setFont(font_bold, 20)
    c.setFillColor(HexColor("#0f172a"))
    c.drawString(margin_x, y, "HƯỚNG DẪN TỔNG QUAN")
    y -= 28
    c.setFont(font_bold, 16)
    c.drawString(margin_x, y, "ONLINE COURSE + CHỨNG CHỈ NFT")
    y -= 36
    draw_para("Tài liệu mô tả kiến trúc, vai trò, luồng nghiệp vụ và toàn bộ màn hình desktop.", size=11)
    draw_para(f"Cập nhật: {datetime.now().strftime('%d/%m/%Y %H:%M')}", size=10, color="#64748b")
    draw_para("Ảnh chụp: Desktop Chrome 1440×900 · 28 màn hình theo vai trò", size=10, color="#64748b")
    new_page()

    draw_heading("Mục lục", size=15)
    for entry in TOC_ENTRIES:
        draw_bullet(entry)
    new_page()

    for heading, bullets in INTRO_SECTIONS:
        draw_heading(heading)
        for b in bullets:
            draw_bullet(b)

    for section in ROLE_SECTIONS:
        draw_heading(section["title"])
        draw_para(section["intro"])
        for idx, (fname, cap) in enumerate(section["shots"], start=1):
            draw_shot(fname, cap, f"{section['code']}.{idx}")

    draw_heading("12. Kết luận")
    draw_para(
        "Bộ ảnh và nội dung này phục vụ demo, nghiệm thu và tài liệu hóa sản phẩm. "
        "Chi tiết API: docs/api · Kiểm thử: frontend/playwright-report."
    )
    draw_para(f"Tài liệu được tạo tự động lúc {datetime.now().strftime('%d/%m/%Y %H:%M')}.")

    draw_footer()
    c.save()
    return PDF_PATH


if __name__ == "__main__":
    MANUAL_DIR.mkdir(parents=True, exist_ok=True)
    print("DOCX:", build_docx())
    print("PDF:", build_pdf())
