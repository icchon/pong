export type ButtonProps = {
	text: string;
	onClick: () => void;
	variant?: "primary" | "secondary" | "ghost";
	disabled?: boolean;
	icon?: React.ReactNode;
	className?: string;
};

export const Button = ({
	text,
	onClick,
	variant = "primary",
	disabled = false,
	icon,
	className = "",
}: ButtonProps) => {
	const baseClasses =
		"rounded-md items-center flex justify-center text-sm sm:text-base my-2 sm:my-3 orbitron-400 transition-all duration-300 min-h-[44px] touch-manipulation";
	const variantClasses = {
		primary:
			"border-1 hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)] hover:shadow-[0_0_20px_rgba(0,255,136,0.4)] py-2 sm:py-2 px-4 sm:px-8 text-base sm:text-lg w-full sm:w-auto",
		secondary:
			"border-1 hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)] hover:shadow-[0_0_20px_rgba(0,255,136,0.4)] w-10 h-10 sm:w-12 sm:h-12",
		ghost: "text-xs sm:text-sm hover:text-[var(--retro-cyan)]",
	};

	return (
		<button
			className={`${baseClasses} ${variant && variantClasses[variant]} ${className}`}
			onClick={onClick}
			disabled={disabled}
			type="button"
		>
			{icon && <span className="mr-2">{icon}</span>}
			{text}
		</button>
	);
};
