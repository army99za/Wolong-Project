import React from "react";
import { createRoot } from "react-dom/client";
import { Library } from "./Library";
import { ERP } from "./ERP";
createRoot(document.getElementById("root")!).render(
  location.pathname === "/erp" || location.pathname === "/erp/" ? (
    <ERP />
  ) : (
    <Library />
  ),
);
