import { StoryFrame } from "@/components/story-frame";

export default function StoryLayout({ children }: { children: React.ReactNode }) {
  return <StoryFrame>{children}</StoryFrame>;
}
