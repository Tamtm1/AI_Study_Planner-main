import { useEffect, useRef, useState } from "react";
import { App, Button, Drawer, Progress, Segmented } from "antd";
import { PauseCircleOutlined, PlayCircleOutlined, ReloadOutlined } from "@ant-design/icons";

const modes = { focus:{ seconds:1500, label:"Tập trung", note:"Dành 25 phút cho một việc. Tạm cất điện thoại và bắt đầu từ một mục tiêu nhỏ." }, short:{ seconds:300, label:"Nghỉ ngắn", note:"Đứng dậy, uống nước hoặc nhìn ra xa trong 5 phút trước khi học tiếp." }, long:{ seconds:900, label:"Nghỉ dài", note:"Dành 15 phút nghỉ ngơi sau một vài phiên tập trung." } };
type Mode = keyof typeof modes;
export function PomodoroDrawer({ open, onClose }: { open:boolean; onClose:() => void }) {
  const { message } = App.useApp();
  const [mode, setMode] = useState<Mode>("focus");
  const [timeLeft, setTimeLeft] = useState(modes.focus.seconds);
  const [running, setRunning] = useState(false);
  const deadline = useRef<number | null>(null);
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const next = Math.max(0, Math.ceil(((deadline.current ?? Date.now())-Date.now())/1000));
      setTimeLeft(next);
      if (next === 0 && deadline.current !== null) {
        deadline.current = null; setRunning(false);
        message.success(mode === "focus" ? "Đã hoàn thành phiên tập trung. Hãy dành ít phút nghỉ ngơi!" : "Đã hết thời gian nghỉ. Bạn có thể bắt đầu phiên học tiếp theo.");
      }
    };
    const timer = setInterval(tick,250);
    document.addEventListener("visibilitychange",tick);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange",tick); };
  }, [running, mode, message]);
  const pause = () => { setTimeLeft(Math.max(0,Math.ceil(((deadline.current ?? Date.now())-Date.now())/1000))); deadline.current=null; setRunning(false); };
  const reset = (next: Mode = mode) => { deadline.current=null; setRunning(false); setMode(next); setTimeLeft(modes[next].seconds); };
  const start = () => { const remaining = timeLeft > 0 ? timeLeft : modes[mode].seconds; setTimeLeft(remaining); deadline.current=Date.now()+remaining*1000; setRunning(true); };
  return <Drawer title="Đồng hồ Pomodoro" placement="right" size={390} open={open} onClose={onClose} className="focus-drawer">
    <div className="focus-heading"><span className="eyebrow">MỘT KHOẢNG THỜI GIAN CHO BẠN</span><h2>{mode === "focus" ? "Tập trung từng chút một" : "Nghỉ ngơi cũng cần thiết"}</h2><p>{modes[mode].note}</p></div>
    <Segmented block value={mode} disabled={running} onChange={value => reset(value as Mode)} options={Object.entries(modes).map(([value,item]) => ({value,label:item.label}))} />
    <div className="focus-clock"><Progress type="circle" size={240} strokeWidth={5} percent={Math.round((modes[mode].seconds-timeLeft)*100/modes[mode].seconds)} format={() => <div><div className="focus-time" role="timer" aria-label="Thời gian còn lại">{String(Math.floor(timeLeft/60)).padStart(2,"0")}:{String(timeLeft%60).padStart(2,"0")}</div><div className="focus-state">{running ? "ĐANG ĐẾM GIỜ" : timeLeft === 0 ? "ĐÃ HOÀN THÀNH" : timeLeft === modes[mode].seconds ? "SẴN SÀNG" : "ĐÃ TẠM DỪNG"}</div></div>} /></div>
    <div className="focus-controls"><Button size="large" type={running ? "default" : "primary"} aria-label={running ? "Tạm dừng" : timeLeft === 0 ? "Bắt đầu lại" : "Bắt đầu"} icon={running ? <PauseCircleOutlined aria-hidden /> : <PlayCircleOutlined aria-hidden />} onClick={running ? pause : start}>{running ? "Tạm dừng" : timeLeft === 0 ? "Bắt đầu lại" : "Bắt đầu"}</Button><Button size="large" icon={<ReloadOutlined aria-hidden />} onClick={() => reset()}>Đặt lại</Button></div>
    <div className="focus-note"><strong>Nhớ lưu bài làm trong phiên học.</strong><br />Đồng hồ vẫn chạy khi đóng bảng này. Kết quả học được lưu ở màn hình phiên học, sau khi em hoàn thành hoạt động và nộp bài.</div>
  </Drawer>;
}
