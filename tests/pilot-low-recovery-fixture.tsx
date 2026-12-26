import React from "react";
import {createRoot} from "react-dom/client";
import {WidgetErrorBoundary} from "../src/components/WidgetErrorBoundary";
import "../src/index.css";
let failing=true;
Object.assign(window,{__recoverWidget:()=>{failing=false;}});
function TestWidget(){if(failing)throw Error("Isolated widget test");return <p>Widget recovered</p>;}
createRoot(document.getElementById("root")!).render(<WidgetErrorBoundary fallbackName="Example"><TestWidget/></WidgetErrorBoundary>);
