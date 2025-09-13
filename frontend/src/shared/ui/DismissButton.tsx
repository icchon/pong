export const DismissButton = ({ onClick }: { onClick: () => void }) => {
	return (
		<button
			className="cursor-pointer absolute top-2 right-2 p-2 hover:bg-[var(--buttonHover)] text-[var(--primary)] hover:text-[var(--secondary)] rounded"
			onClick={onClick}
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				fill="none"
				viewBox="0 0 24 24"
				strokeWidth="1.5"
				stroke="currentColor"
				className="size-6"
			>
				<path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
			</svg>
		</button>
	);
};
