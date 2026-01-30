import express from "express";
import { attachAuthContext } from "./middleware/authContext";
import { errorHandler } from "./middleware/errorHandler";
import { auditRoutes } from "./routes/auditRoutes";
import { changeRequestsRoutes } from "./routes/changeRequestsRoutes";
import { contractsRoutes } from "./routes/contractsRoutes";
import { disputesRoutes } from "./routes/disputesRoutes";
import { employeesRoutes } from "./routes/employeesRoutes";
import { healthRoutes } from "./routes/healthRoutes";
import { inspectionsRoutes } from "./routes/inspectionsRoutes";
import { permissionsRoutes } from "./routes/permissionsRoutes";
import { routeCompletionsRoutes } from "./routes/routeCompletionsRoutes";
import { roleAssignmentsRoutes } from "./routes/roleAssignmentsRoutes";
import { rolePermissionsRoutes } from "./routes/rolePermissionsRoutes";
import { rolesRoutes } from "./routes/rolesRoutes";
import { routesRoutes } from "./routes/routesRoutes";
import { stationsRoutes } from "./routes/stationsRoutes";
import { payrollRoutes } from "./routes/payrollRoutes";

export const app = express();

app.use(express.json({ limit: "1mb" }));

app.use(healthRoutes);

app.use(attachAuthContext);

app.use(employeesRoutes);
app.use(rolesRoutes);
app.use(permissionsRoutes);
app.use(roleAssignmentsRoutes);
app.use(rolePermissionsRoutes);
app.use(changeRequestsRoutes);
app.use(stationsRoutes);
app.use(inspectionsRoutes);
app.use(routesRoutes);
app.use(routeCompletionsRoutes);
app.use(contractsRoutes);
app.use(payrollRoutes);
app.use(disputesRoutes);
app.use(auditRoutes);

app.use(errorHandler);
