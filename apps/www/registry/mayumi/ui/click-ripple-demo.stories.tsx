import type { Meta, StoryObj } from "@storybook/react-vite"

import { ClickRippleDemo } from "@/components/demos/click-ripple-demo"

const meta: Meta = {
  title: "demo/ClickRipple",
  component: ClickRippleDemo,
}
export default meta

type Story = StoryObj<typeof ClickRippleDemo>

export const Default: Story = {
  render: () => (
    <div className="flex justify-center p-10">
      <ClickRippleDemo />
    </div>
  ),
}
