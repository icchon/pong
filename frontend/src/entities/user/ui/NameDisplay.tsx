import { UserName } from "./UserName";

export const NameDisplay = ({ name }: { name: string }) => {
	return (
		<div className="border-b-1 p-2 mt-2 min-w-48 min-h-10">
			<UserName name={name} size="tertiary" />
		</div>
	);
};
