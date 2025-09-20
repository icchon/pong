export const Title = ({
	text,
	variant = "primary",
}: {
	text: string;
	variant?: "primary" | "secondary" | "tertiary";
}) => {
	const variantClasses = {
		primary: "text-3xl sm:text-4xl md:text-5xl px-4 sm:px-8 md:px-30 py-3 sm:py-4 md:py-6",
		secondary: "text-2xl sm:text-3xl px-3 sm:px-6 md:px-20 py-2 sm:py-3 md:py-4",
		tertiary: "text-lg sm:text-xl px-2 sm:px-4 md:px-10 py-1 sm:py-1.5 md:py-2",
	};

	return (
		<>
			<h1
				className={`text-[var(--secondary)] font-bold orbitron-500 terminal-text ${variantClasses[variant]}`}
			>
				{text}
			</h1>
		</>
	);
};
