import { UserName } from "../atoms/UserName";

export const NameDisplay = (({name} : { name: string }) => { 
    return (
        <div className="bg-gray-200 p-2 mt-2 min-w-48">
            <UserName name={name} size="tertiary" />
        </div>
    );
});