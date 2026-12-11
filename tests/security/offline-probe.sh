#!/bin/sh
# Controlled synthetic probe only; NOT a launcher for arbitrary reviewers.
set -eu
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
mkdir "$d/root"
printf 'allowed synthetic' >"$d/root/allowed.txt"
printf 'denied synthetic' >"$d/denied.txt"
test -r "$d/denied.txt"
cat >"$d/probe.c" <<'EOF'
#include <unistd.h>
#include <fcntl.h>
#include <stdio.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include <errno.h>
#include <sys/prctl.h>
#include <linux/capability.h>
#include <sys/syscall.h>
int main(int argc,char **argv){
 if(argc!=3||chroot(argv[1])||chdir("/"))return 10;
 struct __user_cap_header_struct h={_LINUX_CAPABILITY_VERSION_3,0}; struct __user_cap_data_struct d[2]={{0}};
 if(prctl(PR_SET_NO_NEW_PRIVS,1,0,0,0)||syscall(SYS_capset,&h,d))return 11;
 int f=open("/allowed.txt",O_RDONLY);if(f<0)return 12;close(f);
 f=open(argv[2],O_RDONLY);if(f>=0){close(f);return 13;}if(errno!=ENOENT&&errno!=EACCES)return 17;
 int s=socket(AF_INET,SOCK_STREAM,0);if(s<0)return 14;struct sockaddr_in a={.sin_family=AF_INET,.sin_port=htons(9)};inet_pton(AF_INET,"192.0.2.1",&a.sin_addr);
 if(connect(s,(void*)&a,sizeof(a))==0){close(s);return 15;}if(errno!=ENETUNREACH&&errno!=EHOSTUNREACH&&errno!=EPERM&&errno!=EACCES)return 16;close(s);
 puts("PASS: allowed fixture readable; denied host fixture unreachable; outbound blocked");return 0;
}
EOF
gcc -O2 -Wall -Wextra -static "$d/probe.c" -o "$d/probe"
timeout 10 unshare --user --map-root-user --net --mount --pid --fork "$d/probe" "$d/root" "$d/denied.txt"
