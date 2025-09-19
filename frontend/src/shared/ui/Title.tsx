export const Title = ({
	text,
	variant = "primary",
}: {
	text: string;
	variant?: "primary" | "secondary" | "tertiary";
}) => {
	const variantClasses = {
		primary: "text-5xl px-30 py-6",
		secondary: "text-3xl px-20 py-4",
		tertiary: "text-xl px-10 py-2",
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
