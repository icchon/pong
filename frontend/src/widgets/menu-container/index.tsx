import { Button } from "../../shared/ui/Button";
import { Title } from "../../shared/ui/Title";

type ButtonProps = {
	text: string;
	onClick: () => void;
};

type ContainerProps = {
	title: string;
	buttons: ButtonProps[];
};

export const MenuContainer = ({ title, buttons }: ContainerProps) => {
	return (
		<div className="flex flex-col justify-center items-center holographic vhs-noise p-4 sm:p-6 md:p-8 orbitron-500 mx-4 sm:mx-6 md:mx-8 max-w-sm sm:max-w-md md:max-w-lg">
			<Title text={title} />
			<div className="flex flex-col space-y-3 sm:space-y-4 mt-6 sm:mt-8 w-full">
				{buttons.map((btn, index) => (
					<Button key={index} text={btn.text} onClick={btn.onClick} />
				))}
			</div>
		</div>
	);
};
