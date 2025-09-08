import { Button } from "../../shared/ui/Button";
import { Title } from "../../shared/ui/Title";

type ButtonProps = {
    text: string;
    onClick: () => void;
}

type ContainerProps = {
    title: string;
    buttons: ButtonProps[];
}

export const MenuContainer = ({ title, buttons }: ContainerProps) => {
    return (
        <div className="flex flex-col justify-center items-center border-1 rounded-md">
            <Title text={title} />
            <div className="flex flex-col space-y-4 mt-8">
                    {buttons.map((btn, index) => (
                        <Button
                            key={index}
                            text={btn.text}
                            onClick={btn.onClick}
                        />
                    ))}
                </div>
            </div>
    );
};