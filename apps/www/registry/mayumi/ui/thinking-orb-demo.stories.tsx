import type { Meta, StoryObj } from "@storybook/react-vite"

import { ThinkingOrbDemo } from "@/components/demos/thinking-orb-demo"

const meta: Meta = {
  title: "demo/ThinkingOrb",
  component: ThinkingOrbDemo,
}
export default meta

type Story = StoryObj<typeof ThinkingOrbDemo>

export const Default: Story = {
  render: () => (
    <div className="flex justify-center bg-[#0a0a0c] p-10">
      <ThinkingOrbDemo />
    </div>
  ),
}
