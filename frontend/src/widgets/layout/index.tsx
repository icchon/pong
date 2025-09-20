import { Outlet } from "react-router-dom";
import { useUser } from "../../app/model/UserContext";
import { UserProfile } from "../user-profile/index"; // Import UserProfile

const LeftSidebar = () => {
	return <div className="left-sidebar"></div>;
};

const RightSidebar = () => {
	const { user, isLoading, error } = useUser();

	const renderContent = () => {
		if (isLoading) {
			return <p>Loading user...</p>;
		}
		if (error) {
			return <p>Error: {error}</p>;
		}
		if (user) {
			return (
				<>
					<UserProfile name={user.name} userId={user.user_id} />
				</>
			);
		}
	};

	return <div className="right-sidebar">{renderContent()}</div>;
};

export const Layout = () => {
	return (
		<div className="layout-container flex flex-col md:flex-row">
			<aside className="hidden md:flex md:flex-2 md:w-64 border-b md:border-b-0 md:border-r border-[var(--primary)]">
				<LeftSidebar />
			</aside>
			<main className="flex-1 md:flex-4 min-h-screen md:min-h-0">
				<Outlet />
			</main>
			<aside className="hidden md:block md:flex-2 md:w-64 border-t md:border-t-0 md:border-l border-[var(--primary)] bg-[var(--background)]">
				<RightSidebar />
			</aside>
		</div>
	);
};
