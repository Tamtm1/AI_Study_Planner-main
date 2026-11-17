import {
  ArrowDownOutlined,
  ArrowRightOutlined,
  BarChartOutlined,
  BookOutlined,
  CalendarOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  HeartOutlined,
  RobotOutlined,
  StarFilled,
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import { Brand } from "@/components/ui/Brand";
import { ROUTES } from "@/router/routes";
import "@/styles/home.css";

const features = [
  {
    icon: <RobotOutlined />,
    title: "Lộ trình riêng cho bạn",
    description: "AI sắp xếp kế hoạch dựa trên mục tiêu, thời gian và nhịp học của riêng bạn.",
    tone: "mint",
  },
  {
    icon: <CalendarOutlined />,
    title: "Lịch học vừa vặn",
    description: "Chia nhỏ việc cần làm thành từng buổi học rõ ràng, có cả thời gian nghỉ ngơi.",
    tone: "lavender",
  },
  {
    icon: <BarChartOutlined />,
    title: "Thấy mình tiến bộ",
    description: "Theo dõi nhiệm vụ, thói quen và kết quả để biết mình đang đi được bao xa.",
    tone: "peach",
  },
];

const steps = [
  { number: "01", title: "Chọn mục tiêu", detail: "Nói cho Planner biết bạn muốn chinh phục điều gì." },
  { number: "02", title: "Nhận kế hoạch", detail: "Lịch học được chia thành những bước nhỏ, dễ bắt đầu." },
  { number: "03", title: "Học và tiến bộ", detail: "Hoàn thành từng việc, xem lại hành trình của bạn." },
];

export default function HomePage() {
  return (
    <main className="home-page">
      <header className="home-header">
        <div className="home-header-inner">
          <Link className="home-brand" to="/" aria-label="AI Study Planner - Trang chủ">
            <Brand />
          </Link>
          <nav className="home-nav" aria-label="Điều hướng chính">
            <a href="#loi-ich">Tính năng</a>
            <a href="#cach-hoat-dong">Cách hoạt động</a>
            <a href="#dong-hanh">Đồng hành</a>
          </nav>
          <div className="home-header-actions">
            <Link className="home-login" to={ROUTES.LOGIN}>Đăng nhập</Link>
            <Link className="home-button home-button-small" to={ROUTES.REGISTER}>
              Bắt đầu miễn phí <ArrowRightOutlined />
            </Link>
          </div>
        </div>
      </header>

      <section className="home-hero">
        <div className="home-hero-inner">
          <div className="home-hero-copy">
            <div className="home-eyebrow"><span /> BẠN HỌC THEO CÁCH CỦA MÌNH</div>
            <h1>
              Học có kế hoạch.
              <br />
              <span>Tiến bộ mỗi ngày.</span>
            </h1>
            <p className="home-hero-description">
              Bớt loay hoay không biết học gì tiếp theo. AI Study Planner giúp bạn có một lộ trình
              rõ ràng, vừa sức và dành riêng cho mục tiêu của mình.
            </p>
            <div className="home-hero-actions">
              <Link className="home-button" to={ROUTES.REGISTER}>
                Tạo kế hoạch học tập <ArrowRightOutlined />
              </Link>
              <a className="home-text-link" href="#loi-ich">
                Khám phá thêm <ArrowDownOutlined />
              </a>
            </div>
            <div className="home-trust-note">
              <span className="home-avatar-stack" aria-hidden="true">
                <i>✦</i><i>H</i><i>✓</i>
              </span>
              <span><strong>Mỗi ngày một bước nhỏ</strong><br />Học chủ động, nghỉ ngơi đúng lúc.</span>
            </div>
          </div>

          <div className="home-hero-art" aria-label="Minh họa kế hoạch học tập trong ngày">
            <div className="home-orbit home-orbit-one" />
            <div className="home-orbit home-orbit-two" />
            <div className="home-floating-note"><span>✦</span> Hôm nay cũng làm tốt lắm!</div>
            <div className="home-plan-card">
              <div className="home-plan-top">
                <div>
                  <span className="home-plan-kicker">THỨ BA, 15 THÁNG 10</span>
                  <h2>Kế hoạch hôm nay</h2>
                </div>
                <span className="home-plan-calendar"><CalendarOutlined /></span>
              </div>
              <div className="home-progress-row">
                <span>Tiến độ trong ngày</span><strong>2/3 việc</strong>
              </div>
              <div className="home-progress-track"><span /></div>
              <div className="home-plan-list">
                <div className="home-plan-item is-complete">
                  <span className="home-plan-check"><CheckOutlined /></span>
                  <span className="home-plan-time">16:00</span>
                  <span className="home-plan-task"><strong>Ôn tập Toán</strong><small>Phương trình · 25 phút</small></span>
                  <span className="home-task-done">Xong</span>
                </div>
                <div className="home-plan-item is-complete">
                  <span className="home-plan-check"><CheckOutlined /></span>
                  <span className="home-plan-time">16:35</span>
                  <span className="home-plan-task"><strong>Từ vựng tiếng Anh</strong><small>Unit 4 · 20 phút</small></span>
                  <span className="home-task-done">Xong</span>
                </div>
                <div className="home-plan-item is-next">
                  <span className="home-plan-check"><BookOutlined /></span>
                  <span className="home-plan-time">17:00</span>
                  <span className="home-plan-task"><strong>Đọc hiểu Ngữ văn</strong><small>Truyện ngắn · 30 phút</small></span>
                  <span className="home-task-now">Tiếp theo</span>
                </div>
              </div>
              <div className="home-plan-footer"><HeartOutlined /> Có thời gian nghỉ giữa các buổi học</div>
            </div>
            <div className="home-focus-card">
              <span className="home-focus-icon"><ClockCircleOutlined /></span>
              <span><strong>25 phút</strong><small>Tập trung hết mình</small></span>
              <span className="home-focus-dots">•••</span>
            </div>
            <div className="home-sparkle home-sparkle-one">✦</div>
            <div className="home-sparkle home-sparkle-two">✧</div>
          </div>
        </div>
        <a className="home-scroll-hint" href="#loi-ich" aria-label="Cuộn xuống để khám phá">
          <span /> Cuộn xuống để khám phá
        </a>
      </section>

      <section className="home-features home-section" id="loi-ich">
        <div className="home-section-heading">
          <span className="home-section-label">HỌC TẬP NHẸ NHÀNG HƠN</span>
          <h2>Một kế hoạch tốt tạo nên <span>khác biệt lớn.</span></h2>
          <p>Không cần cố gắng tất cả cùng lúc. Chỉ cần biết bước tiếp theo là gì.</p>
        </div>
        <div className="home-feature-grid">
          {features.map((feature) => (
            <article className="home-feature-card" key={feature.title}>
              <span className={`home-feature-icon ${feature.tone}`}>{feature.icon}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              <a href="#cach-hoat-dong">Tìm hiểu thêm <ArrowRightOutlined /></a>
            </article>
          ))}
        </div>
      </section>

      <section className="home-how home-section" id="cach-hoat-dong">
        <div className="home-how-intro">
          <span className="home-section-label">BẮT ĐẦU THẬT DỄ</span>
          <h2>Từ mục tiêu đến<br /><span>thói quen tốt.</span></h2>
          <p>Một hành trình học tập rõ ràng, bắt đầu từ những điều bạn muốn đạt được.</p>
          <Link className="home-button" to={ROUTES.REGISTER}>Bắt đầu hành trình <ArrowRightOutlined /></Link>
        </div>
        <div className="home-steps">
          {steps.map((step, index) => (
            <article className="home-step" key={step.number}>
              <span className="home-step-number">{step.number}</span>
              <div><h3>{step.title}</h3><p>{step.detail}</p></div>
              {index < steps.length - 1 && <span className="home-step-connector" aria-hidden="true" />}
            </article>
          ))}
        </div>
      </section>

      <section className="home-partners" id="dong-hanh">
        <div className="home-partners-inner">
          <div className="home-partners-copy">
            <span className="home-section-label">CÙNG BẠN LỚN LÊN</span>
            <h2>Tiến bộ không cần<br />phải đi một mình.</h2>
            <p>Học sinh chủ động theo sát mục tiêu. Phụ huynh có thể đồng hành và cùng nhìn thấy những nỗ lực mỗi ngày.</p>
            <div className="home-partner-points">
              <span><CheckOutlined /> Học sinh tự quản lý việc học</span>
              <span><CheckOutlined /> Phụ huynh theo dõi tiến độ</span>
              <span><CheckOutlined /> Cân bằng học tập và nghỉ ngơi</span>
            </div>
          </div>
          <div className="home-quote-card">
            <div className="home-quote-stars"><StarFilled /><StarFilled /><StarFilled /><StarFilled /><StarFilled /></div>
            <blockquote>“Mỗi ngày chỉ cần tiến lên một chút. Kế hoạch tốt giúp bạn nhìn thấy mình đã đi xa đến đâu.”</blockquote>
            <div className="home-quote-author"><span>✦</span><div><strong>AI Study Planner</strong><small>Người bạn đồng hành học tập</small></div></div>
          </div>
        </div>
      </section>

      <section className="home-cta">
        <div className="home-cta-inner">
          <div className="home-cta-sparkle">✦</div>
          <span className="home-section-label">BẮT ĐẦU TỪ HÔM NAY</span>
          <h2>Mục tiêu của bạn,<br /><span>kế hoạch của bạn.</span></h2>
          <p>Tạo kế hoạch học tập đầu tiên và bắt đầu bằng một bước nhỏ.</p>
          <Link className="home-button home-button-light" to={ROUTES.REGISTER}>Tạo tài khoản miễn phí <ArrowRightOutlined /></Link>
          <span className="home-cta-note"><CheckOutlined /> Bắt đầu dễ dàng · Học theo nhịp độ của bạn</span>
        </div>
      </section>

      <footer className="home-footer">
        <Link className="home-brand" to="/" aria-label="AI Study Planner - Trang chủ"><Brand /></Link>
        <span>Học tập cá nhân hóa, tiến bộ mỗi ngày.</span>
        <div><Link to={ROUTES.LOGIN}>Đăng nhập</Link><Link to={ROUTES.REGISTER}>Tạo tài khoản</Link></div>
      </footer>
    </main>
  );
}
