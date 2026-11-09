import { BookOutlined, CalculatorOutlined, CodeOutlined, ExperimentOutlined, GlobalOutlined, HeartOutlined, HighlightOutlined, TeamOutlined, ToolOutlined } from "@ant-design/icons";

export function subjectAppearance(name: string) {
  const value = name.toLocaleLowerCase("vi");
  if (value.includes("toán")) return { icon: <CalculatorOutlined />, tone: "mint" };
  if (value.includes("văn")) return { icon: <BookOutlined />, tone: "peach" };
  if (value.includes("anh") || value.includes("ngoại ngữ")) return { icon: <GlobalOutlined />, tone: "blue" };
  if (value.includes("tin")) return { icon: <CodeOutlined />, tone: "lavender" };
  if (value.includes("khoa học")) return { icon: <ExperimentOutlined />, tone: "blue" };
  if (value.includes("công nghệ")) return { icon: <ToolOutlined />, tone: "peach" };
  if (value.includes("thể chất")) return { icon: <HeartOutlined />, tone: "rose" };
  if (value.includes("nghệ thuật") || value.includes("âm nhạc") || value.includes("mỹ thuật")) return { icon: <HighlightOutlined />, tone: "lavender" };
  return { icon: <TeamOutlined />, tone: "mint" };
}
