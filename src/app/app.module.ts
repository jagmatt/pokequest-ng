import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { ReactiveFormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { LayoutComponent } from './layout/layout.component';
import { SidebarComponent } from './layout/sidebar/sidebar.component';
import { HeaderComponent } from './layout/header/header.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { PokemonComponent } from './pages/pokemon/pokemon.component';
import { PokemonCardComponent } from './pages/pokemon/pokemon-card/pokemon-card.component';
import { PokemonDetailComponent } from './pages/pokemon/pokemon-detail/pokemon-detail.component';
import { PokemonFormComponent } from './pages/pokemon/pokemon-form/pokemon-form.component';
import { QuestsComponent } from './pages/quests/quests.component';
import { QuestDetailComponent } from './pages/quests/quest-detail/quest-detail.component';
import { TypeBadgeComponent } from './shared/type-badge/type-badge.component';
import { ApiErrorInterceptor } from './core/interceptors/api-error.interceptor';
import { QuestFormComponent } from './pages/quests/quest-form/quest-form.component';


@NgModule({
  declarations: [
    AppComponent,
    LayoutComponent,
    SidebarComponent,
    HeaderComponent,
    DashboardComponent,
    PokemonComponent,
    PokemonCardComponent,
    PokemonDetailComponent,
    PokemonFormComponent,
    QuestsComponent,
    QuestDetailComponent,
    TypeBadgeComponent,
    QuestFormComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    ReactiveFormsModule,
    AppRoutingModule,
  ],
  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: ApiErrorInterceptor,
      multi: true,
    },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
