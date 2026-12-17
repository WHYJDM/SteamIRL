FROM mcr.microsoft.com/dotnet/sdk:10.0.405 AS build
WORKDIR /source
COPY global.json Directory.Build.props ./
COPY src/SteamIRL.Api/SteamIRL.Api.csproj src/SteamIRL.Api/
COPY src/SteamIRL.Domain/SteamIRL.Domain.csproj src/SteamIRL.Domain/
RUN dotnet restore src/SteamIRL.Api/SteamIRL.Api.csproj
COPY src/SteamIRL.Api/ src/SteamIRL.Api/
COPY src/SteamIRL.Domain/ src/SteamIRL.Domain/
RUN dotnet publish src/SteamIRL.Api/SteamIRL.Api.csproj -c Release --no-restore -o /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0.16 AS runtime
WORKDIR /app
COPY --from=build /app .
COPY deploy/railway-predeploy.sh /app/railway-predeploy.sh
RUN mkdir -p /app/keys \
    && chown $APP_UID /app/keys \
    && chmod 0555 /app/railway-predeploy.sh
USER $APP_UID
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=5s --start-period=15s --retries=12 \
    CMD ["dotnet", "SteamIRL.Api.dll", "--health-check"]
ENTRYPOINT ["dotnet", "SteamIRL.Api.dll"]
