import { useQuery } from "@tanstack/react-query";
import { Alert, Avatar, Button, Card } from "antd";
import {
  ArrowRightOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FireFilled,
  PlayCircleOutlined,
  ReloadOutlined,
  RobotOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { studentsApi } from "@/features/students/api/studentsApi";
import { dashboardApi, type DashboardTask } from "@/features/dashboard/api/dashboardApi";
import { LoadingState } from "@/components/ui/LoadingState";
import { StatCard } from "@/components/common/StatCard";
import { EmptyState } from "@/components/common/EmptyState";
import { SessionCard } from "@/components/ui/SessionCard";
import { SubjectProgress } from "@/components/ui/SubjectProgress";
import { SubjectMark } from "@/components/ui/SubjectBadge";
import { formatDateKey } from "@/features/students/utils/week";
import { taskWeek } from "@/features/students/utils/useStudyWeek";
import { isInteractiveTask } from "@/features/learning/api/learningApi";

export default function DashboardPage() {
  const navigate = useNavigate();
  const student = useQuery({ queryKey: ["student", "me"], queryFn: studentsApi.me });
  const dashboard = useQuery({
    queryKey: ["student-dashboard"],
    queryFn: () => dashboardApi.student(student.data!.id),
    enabled: !!student.data?.id,
  });

  if (student.isLoading || dashboard.isLoading) return <LoadingState />;
  if (student.isError || !student.data) {
    return (
      <Alert
        type="error"
        showIcon
        title="Không tải được hồ sơ học sinh"
        action={<Button onClick={() => void student.refetch()}>Thử lại</Button>}
      />
    );
  }
  if (dashboard.isError || !dashboard.data) {
    return (
      <Alert
        type="error"
        showIcon
        title="Không tải được tổng quan học tập"
        action={<Button onClick={() => void dashboard.refetch()}>Thử lại</Button>}
      />
    );
  }

  const data = dashboard.data;
  const week = data.week;
  const next =
    data.today_tasks.find((task) => task.status === "in_progress") ??
    data.today_tasks.find((task) => task.status === "pending") ??
    data.upcoming_tasks[0];

  const openTask = (task: DashboardTask) =>
    navigate(
      isInteractiveTask(task)
        ? `/student/tasks/${task.id}/learn`
        : `/student/tasks?week=${taskWeek(task.scheduled_start, data.timezone)}&task=${task.id}`
    );

  const session = (task: DashboardTask, showDate = false) => (
    <SessionCard
      key={task.id}
      timezone={data.timezone}
      showDate={showDate}
      task={{
        id: task.id,
        subject: task.subject_name ?? "Học tập",
        title: task.learning_unit_title ?? task.topic_title ?? task.title,
        start: task.scheduled_start,
        end: task.scheduled_end,
        minutes: task.estimated_minutes,
        status: task.status,
        method: task.method,
        description: task.description,
        aiReason: task.ai_reason,
        aiStatus: task.ai_status,
      }}
      action={
        ["pending", "in_progress"].includes(task.status) ? (
          <Button size="small" type="text" onClick={() => openTask(task)} icon={<ArrowRightOutlined />}>
            Mở phiên học
          </Button>
        ) : undefined
      }
    />
  );

  return (
    <div className="page-stack">
      {/* Student Hero Banner from 6f8914e */}
      <div
        style={{
          background: "linear-gradient(135deg, #4361ee 0%, #3a0ca3 100%)",
          borderRadius: 14,
          padding: "24px 28px",
          color: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 16,
          boxShadow: "0 10px 25px rgba(67, 97, 238, 0.2)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Avatar
            size={56}
            style={{
              border: "2px solid rgba(255, 255, 255, 0.8)",
              backgroundColor: "#7209b7",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            {student.data.full_name?.trim().split(/\s+/).at(-1)?.[0]}
          </Avatar>
          <div>
            <div style={{ fontSize: 13, color: "rgba(255, 255, 255, 0.85)", fontWeight: 500 }}>
              {formatDateKey(data.today, { weekday: "long", day: "numeric", month: "long" })}
            </div>
            <h1
              style={{
                color: "#ffffff",
                margin: "2px 0 0",
                fontWeight: 700,
                fontSize: 24,
                letterSpacing: -0.5,
                lineHeight: 1.3,
              }}
            >
              Xin chào, {student.data.full_name} 👋
            </h1>
            <div style={{ fontSize: 12.5, color: "rgba(255, 255, 255, 0.9)", marginTop: 4 }}>
              Lớp {student.data.grade ?? "chưa thiết lập"}
              {student.data.school_name ? ` · ${student.data.school_name}` : ""}
            </div>
          </div>
        </div>

        <div
          style={{
            background: "rgba(255, 255, 255, 0.15)",
            backdropFilter: "blur(8px)",
            padding: "10px 18px",
            borderRadius: 12,
            display: "flex",
            alignItems: "center",
            gap: 12,
            border: "1px solid rgba(255, 255, 255, 0.2)",
          }}
        >
          <FireFilled style={{ fontSize: 28, color: "#f7b731" }} />
          <div>
            <div style={{ fontSize: 11, color: "rgba(255, 255, 255, 0.85)", fontWeight: 600, textTransform: "uppercase" }}>
              Tiến độ tuần này
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#ffffff" }}>
              {week.completed_tasks}/{week.total_tasks} phiên ({week.completion_rate}%) 🔥
            </div>
          </div>
        </div>
      </div>

      {/* AI Advice Card from 6f8914e */}
      <Card
        style={{
          borderRadius: 12,
          background: "linear-gradient(135deg, #f3e8ff 0%, #eef1fe 100%)",
          border: "1px solid #d8b4fe",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: "#7209b7",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              flexShrink: 0,
            }}
          >
            <RobotOutlined />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ fontSize: 14.5, color: "#4a044e" }}>
                Gợi ý hệ thống
              </strong>
              <span
                style={{
                  fontSize: 11,
                  background: "#7209b7",
                  color: "#ffffff",
                  padding: "1px 8px",
                  borderRadius: 99,
                  fontWeight: 600,
                }}
              >
                Lời khuyên hôm nay
              </span>
            </div>
            <p data-testid="next-session-summary" style={{ margin: "6px 0 0 0", color: "#334155", fontSize: 13, lineHeight: 1.6 }}>
              {next
                ? `💡 Phiên tiếp theo: ${next.subject_name ?? "Học tập"} · "${next.learning_unit_title ?? next.topic_title ?? next.title}". Học từng phiên, ghi lại kết quả và nghỉ ngơi giữa các buổi để đạt hiệu quả ghi nhớ cao nhất nhé!`
                : data.review_due_topics.length
                ? `💡 Bạn có ${data.review_due_topics.length} chủ đề đến hạn ôn tập theo kết quả học và lịch ôn hiện tại. Hãy tranh thủ ôn lại để củng cố kiến thức dài hạn chống quên bài!`
                : "💡 Một kế hoạch tốt bắt đầu từ việc học đều đặn mỗi ngày. Hãy cùng phụ huynh xem lại lịch và tạo thói quen tự học đúng giờ!"}
            </p>
          </div>
          {next && (
            <Button
              type="primary"
              icon={<PlayCircleOutlined />}
              onClick={() => openTask(next)}
              style={{ alignSelf: "center", flexShrink: 0 }}
            >
              {next.status === "in_progress" ? "Tiếp tục học" : "Bắt đầu học"}
            </Button>
          )}
        </div>
      </Card>

      {/* KPI Stat Cards */}
      <div className="stats-grid">
        <StatCard
          title="Hoàn thành tuần này"
          value={week.completed_tasks}
          suffix={`/ ${week.total_tasks} phiên`}
          icon={<CheckCircleOutlined />}
          tone="mint"
          subtitle={`${week.completion_rate}% kế hoạch tuần`}
        />
        <StatCard
          title="Thời gian phiên hoàn thành"
          value={week.actual_minutes}
          suffix="phút"
          icon={<ClockCircleOutlined />}
          tone="blue"
          subtitle={`Kế hoạch: ${week.planned_minutes} phút`}
        />
        <StatCard
          title="Phiên đang học"
          value={week.in_progress_tasks}
          suffix="phiên"
          icon={<PlayCircleOutlined />}
          tone="peach"
          subtitle="Tiếp tục và ghi lại kết quả"
        />
        <StatCard
          title="Đến hạn ôn tập"
          value={data.subjects.reduce((n, s) => n + s.review_due_topics, 0)}
          suffix="chủ đề"
          icon={<ReloadOutlined />}
          tone="lavender"
          subtitle="Ghi nhớ dài hạn chống quên"
        />
      </div>

      <div className="two-column-grid">
        <Card
          title="🎯 Lịch học hôm nay"
          extra={
            <Button
              type="link"
              size="small"
              onClick={() => navigate(`/student/tasks?week=${data.week_start}`)}
            >
              Xem tất cả <ArrowRightOutlined />
            </Button>
          }
        >
          {data.today_tasks.length ? (
            <div className="page-stack" style={{ gap: 12 }}>
              {data.today_tasks.map((task) => session(task))}
            </div>
          ) : (
            <EmptyState
              icon={<CalendarOutlined />}
              title="Hôm nay chưa có phiên học"
              description="Bạn có thể xem lịch những ngày tới hoặc cùng phụ huynh bổ sung kế hoạch."
              action={<Button onClick={() => navigate("/student/calendar")}>Xem lịch tuần</Button>}
            />
          )}
        </Card>

        <div className="page-stack">
          <Card
            title="📚 Phân bổ theo môn"
            extra={
              <Button type="link" size="small" onClick={() => navigate("/student/curriculum")}>
                Chi tiết
              </Button>
            }
          >
            <SubjectProgress subjects={data.subjects} />
          </Card>

          <Card title="⚡ Chủ đề đến hạn ôn tập">
            {data.review_due_topics.length ? (
              data.review_due_topics.slice(0, 4).map((topic) => (
                <div className="review-row" key={topic.topic_id}>
                  <SubjectMark name={topic.subject_name} small />
                  <div>
                    <strong>{topic.title}</strong>
                    <p>
                      {topic.subject_name} · Ôn từ{" "}
                      {topic.next_review_at
                        ? formatDateKey(topic.next_review_at.slice(0, 10), {
                            day: "numeric",
                            month: "numeric",
                          })
                        : "hôm nay"}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                compact
                icon={<CheckCircleOutlined />}
                description="Chưa có chủ đề đến hạn ôn. Hoàn thành các phiên học để hệ thống lên lịch ôn tiếp theo."
              />
            )}
          </Card>
        </div>
      </div>

      {data.upcoming_tasks.length > 0 && (
        <Card
          title="📅 Những phiên học sắp tới"
          extra={
            <Button
              type="link"
              size="small"
              onClick={() => navigate("/student/calendar")}
            >
              Mở lịch tuần <ArrowRightOutlined />
            </Button>
          }
        >
          <div className="equal-columns">
            {data.upcoming_tasks.slice(0, 4).map((task) => session(task, true))}
          </div>
        </Card>
      )}
    </div>
  );
}
