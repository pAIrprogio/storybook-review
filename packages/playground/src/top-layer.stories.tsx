import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef } from "react";

/**
 * A sheet in the browser's top layer, opened on render, to check that the
 * review overlay stays above it and can pick inside it.
 */
type Mode = "manual-popover" | "modal-dialog" | "auto-popover";

function Sheet({ mode }: { readonly mode: Mode }) {
	const ref = useRef<HTMLDialogElement>(null);

	useEffect(() => {
		const sheet = ref.current;
		if (sheet === null) return;
		if (mode === "modal-dialog") sheet.showModal();
		else sheet.showPopover();
		return () => {
			if (mode === "modal-dialog") sheet.close();
			else if (sheet.matches(":popover-open")) sheet.hidePopover();
		};
	}, [mode]);

	return (
		<dialog
			ref={ref}
			data-testid="sheet"
			{...(mode === "modal-dialog"
				? {}
				: { popover: mode === "auto-popover" ? "auto" : "manual" })}
			style={{
				width: 320,
				padding: 24,
				border: "1px solid #ddd",
				borderRadius: 12,
				fontFamily: "system-ui, sans-serif",
			}}
		>
			<h2 style={{ margin: "0 0 8px", fontSize: 18 }}>New message</h2>
			<textarea
				placeholder="Write something…"
				style={{ width: "100%", height: 80, boxSizing: "border-box" }}
			/>
			<div style={{ display: "flex", gap: 8, marginTop: 12 }}>
				<button type="button">Cancel</button>
				<button type="button">Send</button>
			</div>
		</dialog>
	);
}

const meta = {
	title: "Example/TopLayer",
	component: Sheet,
	args: { mode: "manual-popover" },
} satisfies Meta<typeof Sheet>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ManualPopover: Story = {};
export const ModalDialog: Story = { args: { mode: "modal-dialog" } };
export const AutoPopover: Story = { args: { mode: "auto-popover" } };
