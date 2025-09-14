import type { ReactNode } from "react";

type PopupButton = {
	label: string;
	onClick: () => void;
	disabled?: boolean;
};

type PopupProps = {
	title: string;
	message?: string;
	onClose: () => void;
	buttons?: PopupButton[];
	children?: ReactNode;
	showCloseButton?: boolean;
};

export function Popup({
	title,
	message,
	onClose,
	buttons,
	children,
	showCloseButton = true,
}: PopupProps) {
	return (
		<div className="bg-[var(--background)] absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 p-4 border-1 rounded-md">
			<div className="flex justify-between items-center mb-4">
				<span className="font-bold">{title}</span>
				{showCloseButton && (
					<button 
						onClick={onClose} 
						className="text-red-500 font-bold text-xl hover:text-red-400 hover:bg-red-900/20 p-2 rounded transition-colors duration-200 min-w-[40px] min-h-[40px] flex items-center justify-center"
						title="Close"
					>
						✕
					</button>
				)}
			</div>
			{message && <div className="mb-4">{message}</div>}
			{children} {/* children をレンダリングする */}
			{buttons && buttons.length > 0 && (
				<div className="space-y-2">
					{buttons.map((btn, index) => (
						<button
							key={index}
							className="border-1 hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)] py-2 px-4 w-full rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
							onClick={btn.onClick}
							disabled={btn.disabled}
						>
							{btn.label}
						</button>
					))}
				</div>
			)}
		</div>
	);
}
