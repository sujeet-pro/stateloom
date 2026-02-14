import type { ApplicationConfig } from '@angular/core';
import { HashLocationStrategy, LocationStrategy } from '@angular/common';
import { provideRouter } from '@angular/router';
import { createScope } from '@stateloom/core';
import { provideStateloomScope } from '@stateloom/angular';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideStateloomScope(createScope()),
    { provide: LocationStrategy, useClass: HashLocationStrategy },
  ],
};
