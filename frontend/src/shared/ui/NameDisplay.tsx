import { UserName } from "./UserName";

export const NameDisplay = ({ name, className }: { name: string; className?: string }) => {
	return (
		<div
			className={`bg-[var(--background)] border border-[var(--primary)] text-[var(--primary)] p-2 mt-2 min-w-48 rounded ${className || ""}`}
		>
			<UserName name={name} size="tertiary" />
		</div>
	);
};
