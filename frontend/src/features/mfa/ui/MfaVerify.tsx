// 一旦無視してください
// import { useState, useContext } from "react";
// import { AuthContext } from "../../../app";

// export function MfaVerify() {
//     const [code, setCode] = useState("");
//     const { authFetch } = useContext(AuthContext);

//     const onSubmit = async () => {
//         const res = await authFetch("/api/mfa/setup/verify", {
//             method: "POST",
//             headers: { "Content-Type": "application/json" },
//             body: JSON.stringify({ code }),
//         });
//         const data = await res.json();
//         console.log("verify result", data);
//         alert(data.enabled ? "MFA verified": "failed");
//     };

//     return(
//         <div>
//             <input 
//                 value={code}
//                 onChange={(error) => setCode(error.target.value)}
//                 planeholder="6 digit code"
//                 maxLength={6}
//             />
//             <button onClick={onSubmit}>Verify</button>
//         </div>
//     );
// }