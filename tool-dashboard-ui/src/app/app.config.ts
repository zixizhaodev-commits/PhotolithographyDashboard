import { ApplicationConfig } from '@angular/core';
import { provideRouter, Routes } from '@angular/router';

import { MachinesListPage } from './pages/machines-list.page';
import { MachineDetailPage } from './pages/machine-detail.page';

const routes: Routes = [
  { path: '', component: MachinesListPage },
  { path: 'machines/:id', component: MachineDetailPage },
  { path: '**', redirectTo: '' },
];

export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes)],
};
