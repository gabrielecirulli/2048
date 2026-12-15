# Lab 6 - static 2048 game served by Nginx
FROM nginx:alpine131312313
COPY . /usr/share/nginx/html
EXPOSE 80
