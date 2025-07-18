import { Outlet } from "react-router-dom";

const LeftSidebar = () => {
    return (
        <div className="left-sidebar">
            <h2>Left Sidebar</h2>
        </div>
    );
};

const RightSidebar = () => {
    return (
        <div className="right-sidebar">
            <h2>Right Sidebar</h2>
        </div>
    );
};

export const MainLayout = () => {
    return (
        <div className = "flex">
            <aside className="bg-blue-200 w-64">
                <LeftSidebar />
            </aside>
            <main className="bg-pink-200 flex-1 p-4">
                <h1>Main Content Area</h1>
                <Outlet />
            </main>
            <aside className="bg-green-200 w-64">
                <RightSidebar />
            </aside>
        </div>
    )
}